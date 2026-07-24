/**
 * AI spend guardrail (roadmap Fase 3 precondition for Claude-live).
 *
 * A hard monthly USD cap on the external AI: before any Claude call we check the
 * org's month-to-date estimated spend; at/over the cap the call is DENIED and
 * the copilot answers with the deterministic explainer instead — the assistant
 * never dies, it just stops spending. Every real call is recorded (also the AI
 * usage audit trail). Cost is estimated from token usage × list price and stored
 * in USD micros (1e6 = $1) as BigInt, so a month of accumulation never drifts.
 *
 * The cost estimator + cap comparison are PURE (unit-tested without a DB); only
 * the read/record helpers touch Prisma.
 */
import { prisma } from '../../lib/prisma.js'

/** List price in USD per 1,000,000 tokens. CONFIRM against anthropic.com/pricing. */
interface ModelPrice {
  inUsdPerMtok: number
  outUsdPerMtok: number
}

// Exact model → price. An UNKNOWN model falls back to the most expensive
// (Opus) tier below, so an unpriced model can never silently under-count spend
// and slip past the cap.
const PRICING: Record<string, ModelPrice> = {
  'claude-opus-4-8': { inUsdPerMtok: 15, outUsdPerMtok: 75 },
  'claude-sonnet-5': { inUsdPerMtok: 3, outUsdPerMtok: 15 },
  'claude-haiku-4-5': { inUsdPerMtok: 1, outUsdPerMtok: 5 },
}
const FALLBACK_PRICE: ModelPrice = { inUsdPerMtok: 15, outUsdPerMtok: 75 }

export function priceFor(model: string): ModelPrice {
  return PRICING[model] ?? FALLBACK_PRICE
}

/**
 * Estimated cost of a call in USD micros (integer). Since micros = usd × 1e6 and
 * usd = tokens / 1e6 × usdPerMtok, the 1e6 factors cancel: micros = tokens ×
 * usdPerMtok. Rounded per side so the total is a clean integer.
 */
export function estimateCostMicros(model: string, inputTokens: number, outputTokens: number): bigint {
  const p = priceFor(model)
  const inMicros = Math.round(Math.max(0, inputTokens) * p.inUsdPerMtok)
  const outMicros = Math.round(Math.max(0, outputTokens) * p.outUsdPerMtok)
  return BigInt(inMicros + outMicros)
}

/**
 * USD cap → micros. A NEGATIVE (or non-finite) cap is the explicit "no cap"
 * sentinel. ZERO means "block ALL AI spend" (0 micros → any spend is at/over it),
 * so a misread "$0 cap" fails CLOSED, not open. The env schema is nonnegative,
 * so "no cap" is deliberately NOT reachable by configuration — a money guardrail
 * must never be disabled by a plausible typo.
 */
export function capMicros(capUsd: number): bigint | null {
  if (!Number.isFinite(capUsd) || capUsd < 0) return null
  return BigInt(Math.round(capUsd * 1_000_000))
}

/** Is the running total already at/over the cap? Pure — the two inputs are known. */
export function isOverCap(monthToDateMicros: bigint, capUsd: number): boolean {
  const cap = capMicros(capUsd)
  if (cap === null) return false
  return monthToDateMicros >= cap
}

const monthStartUtc = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

/** The org's estimated AI spend (micros) since the first of the current UTC month. */
export async function monthToDateSpendMicros(orgId: string, now: Date = new Date()): Promise<bigint> {
  const agg = await prisma.aiSpend.aggregate({
    where: { orgId, occurredAt: { gte: monthStartUtc(now) } },
    _sum: { costUsdMicros: true },
  })
  return agg._sum.costUsdMicros ?? 0n
}

/**
 * True when this org has reached its monthly cap — the caller must then use the
 * deterministic provider instead of Claude. Empty ledger / no cap → false.
 */
export async function isOverMonthlyCap(orgId: string, capUsd: number, now: Date = new Date()): Promise<boolean> {
  if (capMicros(capUsd) === null) return false
  return isOverCap(await monthToDateSpendMicros(orgId, now), capUsd)
}

/** Record one real Claude call. Best-effort — a ledger write must never fail the answer. */
export async function recordSpend(
  orgId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  promptVersion: string,
): Promise<void> {
  await prisma.aiSpend.create({
    data: {
      orgId,
      model,
      inputTokens: Math.max(0, Math.round(inputTokens)),
      outputTokens: Math.max(0, Math.round(outputTokens)),
      costUsdMicros: estimateCostMicros(model, inputTokens, outputTokens),
      promptVersion,
    },
  })
}
