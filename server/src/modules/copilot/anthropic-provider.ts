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
 * PHI NOTE: today all data is synthetic (ALLOW_REAL_PHI is closed off-prod). A
 * de-identification pass on the context (strip names → codes) is REQUIRED before
 * this may run against real PHI. Tracked for Fase 5.
 */
import { logger } from '../../lib/logger.js'
import type { CopilotAnswer, CopilotContext, CopilotProvider, Lang } from './types.js'

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'
const MAX_TOKENS = 800

function systemPrompt(lang: Lang): string {
  const language = lang === 'es' ? 'Spanish (Mexico)' : 'English'
  return [
    'You are the clinical-coordination copilot for LongevAi, a geriatric care platform.',
    `Answer in ${language}. Be concise and use short markdown (**bold**, bullet lines).`,
    'Reason ONLY from the JSON context provided by the user turn. Never invent residents,',
    'vitals, medications, or numbers that are not in the context. If the context lacks the',
    'answer, say so plainly.',
    'Everything you say is ADVISORY ("review suggested") — never a diagnosis, prescription,',
    'or order. Defer clinical decisions to the responsible clinician.',
  ].join(' ')
}

/** Compact the context to the fields the model needs — keeps tokens (and cost) low. */
function contextBlock(ctx: CopilotContext): string {
  const compact = {
    residents: ctx.residents,
    alerts: {
      active: ctx.alerts.active,
      bySeverity: ctx.alerts.bySeverity,
      items: ctx.alerts.items.map((a) => ({
        resident: a.residentName,
        room: a.room,
        severity: a.severity,
        area: a.area,
        detail: a.detail,
      })),
    },
    resident: ctx.resident,
  }
  return `LIVE CONTEXT (JSON):\n${JSON.stringify(compact)}`
}

interface AnthropicResponse {
  content?: Array<{ type: string; text?: string }>
}

export class AnthropicProvider implements CopilotProvider {
  readonly name = 'claude' as const

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async answer(question: string, ctx: CopilotContext): Promise<CopilotAnswer> {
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
        messages: [{ role: 'user', content: `${contextBlock(ctx)}\n\n---\n\nQUESTION: ${question}` }],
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

    if (!text) throw new Error('Anthropic API returned no text content')
    return { answer: text, provider: 'claude', model: this.model }
  }
}
