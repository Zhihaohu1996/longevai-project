/**
 * Anthropic (Claude) provider — the real AI brain, dormant until ANTHROPIC_API_KEY
 * is configured. It grounds Claude in the SAME CopilotContext the deterministic
 * provider uses, so switching on the key upgrades the copilot's reasoning without
 * changing what it is allowed to know.
 *
 * Uses the Messages REST API directly via global fetch — no SDK dependency, so
 * this stays a zero-install config switch on the server.
 *
 * GUARDRAILS (roadmap Fase 3): advisory only, answer in the requested language,
 * reason strictly from the provided context, never invent data or issue orders.
 *
 * PII BOUNDARY: this is the ONLY place resident data leaves the system. The
 * outbound context is DE-IDENTIFIED here — real names and room numbers are
 * replaced with stable codes ("Residente 1"…) before they reach Claude, and the
 * answer's codes are mapped back to real names for the (authorized) staff reader.
 * The deterministic provider, which never leaves the box, keeps real names.
 */
import { logger } from '../../lib/logger.js'
import type { CopilotAlert, CopilotAnswer, CopilotContext, CopilotProvider, Lang } from './types.js'

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'
const MAX_TOKENS = 800

/**
 * System-prompt version tag. BUMP whenever the prompt text below changes so the
 * spend ledger / audit can attribute an answer to the exact prompt that made it.
 */
export const COPILOT_PROMPT_VERSION = 'copilot-2026-07-24'

/** Thrown when Claude returns a 200 with token usage but no usable text — the
 *  call still cost money, so the usage rides on the error for the spend ledger. */
export class EmptyClaudeResponseError extends Error {
  constructor(
    readonly usage: { inputTokens: number; outputTokens: number },
    readonly model: string,
  ) {
    super('Anthropic API returned no text content')
    this.name = 'EmptyClaudeResponseError'
  }
}

/** Age → a re-identification-safe value: all ages 90+ collapse to 90 (HIPAA Safe
 *  Harbor aggregates ages over 89). Exact age is a strong re-identifier in a
 *  geriatric facility, so it is coarsened just like room is dropped. */
function bucketAge(age: number | null): number | null {
  return age == null ? null : Math.min(age, 90)
}

/** Full ISO timestamp → date only (YYYY-MM-DD). A date-and-time is a quasi-
 *  identifier; the model needs recency, not the second. */
const dateOnly = (iso: string): string => iso.slice(0, 10)

function systemPrompt(lang: Lang): string {
  const language = lang === 'es' ? 'Spanish (Mexico)' : 'English'
  return [
    'You are the clinical-coordination copilot for LongevAi, a geriatric care platform.',
    `Answer in ${language}. Be concise and use short markdown (**bold**, bullet lines).`,
    'Reason ONLY from the JSON context provided by the user turn. Never invent residents,',
    'vitals, medications, or numbers that are not in the context. If the context lacks the',
    'answer, say so plainly.',
    'Residents are identified by CODE (e.g. "Residente 1") — use those codes verbatim; there',
    'are no real names in the context by design.',
    'Everything you say is ADVISORY ("review suggested") — never a diagnosis, prescription,',
    'or order. Defer clinical decisions to the responsible clinician.',
  ].join(' ')
}

/**
 * De-identify the context for external transfer. Assigns each resident a stable
 * code, replaces every real name with that code across ALL free-text (alert
 * titles/details embed the name), and drops room numbers (a quasi-identifier).
 * Returns the compact outbound object plus `restore`, which turns the codes in
 * Claude's answer back into real names for the local staff reader.
 */
export function deidentify(ctx: CopilotContext): { compact: unknown; restore: (s: string) => string } {
  const codeById = new Map<string, string>()
  const codeWord = ctx.lang === 'es' ? 'Residente' : 'Resident'
  const codeFor = (residentId: string): string => {
    let code = codeById.get(residentId)
    if (!code) {
      code = `${codeWord} ${codeById.size + 1}`
      codeById.set(residentId, code)
    }
    return code
  }

  // Pass 1: mint a code for every resident referenced anywhere (stable, first-seen).
  const nameByCode = new Map<string, string>() // code → real name (for restore)
  const registerName = (residentId: string, realName: string) => {
    const code = codeFor(residentId)
    if (realName) nameByCode.set(code, realName)
  }
  for (const a of ctx.alerts.items) registerName(a.residentId, a.residentName)
  if (ctx.resident) {
    registerName(ctx.resident.residentId, ctx.resident.displayName)
    for (const a of ctx.resident.alerts) registerName(a.residentId, a.residentName)
  }

  // Scrub: replace every known real name with its code across free text. Longest
  // names first so one name that is a substring of another can't be half-replaced.
  const names = [...nameByCode.entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => b.name.length - a.name.length)
  const scrub = (s: string): string => {
    let out = s
    for (const { code, name } of names) out = out.split(name).join(code)
    return out
  }

  const scrubAlert = (a: CopilotAlert) => ({
    resident: codeFor(a.residentId),
    severity: a.severity,
    area: a.area,
    detail: scrub(a.detail),
  })

  const compact = {
    residents: ctx.residents,
    alerts: {
      active: ctx.alerts.active,
      bySeverity: ctx.alerts.bySeverity,
      items: ctx.alerts.items.map(scrubAlert),
    },
    resident: ctx.resident
      ? {
          resident: codeFor(ctx.resident.residentId),
          age: bucketAge(ctx.resident.age),
          riskLevel: ctx.resident.riskLevel,
          vitals: ctx.resident.vitals.map((v) => ({ ...v, measuredAt: dateOnly(v.measuredAt) })),
          medications: ctx.resident.medications,
          mealAveragePct: ctx.resident.mealAveragePct,
          assessments: ctx.resident.assessments.map((a) => ({ ...a, assessedAt: dateOnly(a.assessedAt) })),
          alerts: ctx.resident.alerts.map(scrubAlert),
        }
      : null,
  }

  // Restore: codes → real names in the answer. Longest codes first ("Residente
  // 10" before "Residente 1") so a shorter code can't clip a longer one.
  const codes = [...nameByCode.entries()].sort((a, b) => b[0].length - a[0].length)
  const restore = (s: string): string => {
    let out = s
    for (const [code, name] of codes) out = out.split(code).join(name)
    return out
  }

  return { compact, restore }
}

function contextBlock(compact: unknown): string {
  return `LIVE CONTEXT (JSON):\n${JSON.stringify(compact)}`
}

interface AnthropicResponse {
  content?: Array<{ type: string; text?: string }>
  usage?: { input_tokens?: number; output_tokens?: number }
}

export class AnthropicProvider implements CopilotProvider {
  readonly name = 'claude' as const

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async answer(question: string, ctx: CopilotContext): Promise<CopilotAnswer> {
    const { compact, restore } = deidentify(ctx)
    const res = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: MAX_TOKENS,
        system: systemPrompt(ctx.lang),
        messages: [{ role: 'user', content: `${contextBlock(compact)}\n\n---\n\nQUESTION: ${question}` }],
      }),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      logger.error({ status: res.status, body: body.slice(0, 500) }, 'anthropic copilot call failed')
      throw new Error(`Anthropic API ${res.status}`)
    }

    const data = (await res.json()) as AnthropicResponse
    const text = (data.content ?? [])
      .filter((b) => b.type === 'text' && b.text)
      .map((b) => b.text!.trim())
      .join('\n')
      .trim()

    const usage = {
      inputTokens: data.usage?.input_tokens ?? 0,
      outputTokens: data.usage?.output_tokens ?? 0,
    }
    // A 200 with no text still consumed (and billed) tokens — carry the usage on
    // the error so the caller records the spend even though there's no answer.
    if (!text) throw new EmptyClaudeResponseError(usage, this.model)
    return {
      answer: restore(text), // codes → real names for the authorized staff reader
      provider: 'claude',
      model: this.model,
      usage,
      promptVersion: COPILOT_PROMPT_VERSION,
    }
  }
}
