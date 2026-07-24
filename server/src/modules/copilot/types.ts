/**
 * Copilot types — the provider-agnostic contract for the AI assistant layer
 * (roadmap Fase 3, "el corazón del producto").
 *
 * The key idea: a single `CopilotContext` is assembled from REAL database rows
 * ONCE, then handed to whichever provider is configured. The deterministic
 * provider turns it into a grounded explanation with no LLM; the Claude provider
 * hands the same context to the model. Swapping them is a config switch
 * (ANTHROPIC_API_KEY), never a rewrite — so the copilot is real today (grounded
 * in live data) and gets smarter the moment the key lands.
 */
import type { RiskLevel, AlertSeverity } from '@prisma/client'

export type Lang = 'es' | 'en'

/** One active alert, already localized to the requested language. */
export interface CopilotAlert {
  residentId: string
  residentName: string
  room: string | null
  severity: AlertSeverity
  area: string
  title: string
  detail: string
}

/** Deep view of one resident — present only when the question is scoped to them. */
export interface CopilotResidentDetail {
  residentId: string
  displayName: string
  room: string | null
  age: number | null
  riskLevel: RiskLevel
  vitals: { type: string; value: number; unit: string; measuredAt: string }[]
  medications: { name: string; doseMg: number; frequencyPerDay: number }[]
  mealAveragePct: number | null
  /** Latest standardized assessment per scale (Barthel, GDS, WHOQOL, …). */
  assessments: { type: string; score: number; assessedAt: string }[]
  alerts: CopilotAlert[]
}

/** Everything an answer may be grounded in. Assembled once, provider-agnostic. */
export interface CopilotContext {
  orgId: string
  lang: Lang
  residents: { total: number; byRisk: Record<RiskLevel, number> }
  alerts: { active: number; bySeverity: Record<AlertSeverity, number>; items: CopilotAlert[] }
  /** Present only when the question was scoped to one resident. */
  resident: CopilotResidentDetail | null
}

export interface CopilotAnswer {
  answer: string
  provider: 'deterministic' | 'claude'
  model: string | null
  /** True when a Claude call was attempted but fell back to the deterministic
   *  explainer (network/API error, or the monthly spend cap) — the copilot
   *  never dies on the user. */
  degraded?: boolean
  /** Token usage of a real Claude call (absent for the deterministic path) —
   *  drives the spend ledger. */
  usage?: { inputTokens: number; outputTokens: number }
  /** Version tag of the system prompt that produced a Claude answer — recorded
   *  for auditability so a prompt change is always traceable. */
  promptVersion?: string
}

export interface CopilotProvider {
  readonly name: 'deterministic' | 'claude'
  answer(question: string, ctx: CopilotContext): Promise<CopilotAnswer>
}
