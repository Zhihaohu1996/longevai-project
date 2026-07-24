import { describe, it, expect } from 'vitest'
import { priceFor, estimateCostMicros, capMicros, isOverCap } from '../src/modules/copilot/spend.js'

/**
 * The AI spend guardrail's cost math is pure integer arithmetic (USD micros,
 * 1e6 = $1) — these tests pin the estimator and the cap comparison the copilot
 * uses to decide "keep spending on Claude" vs "fall back to deterministic".
 */
describe('AI spend estimator', () => {
  it('prices known models and falls back to the Opus (most expensive) tier for unknown', () => {
    expect(priceFor('claude-sonnet-5')).toEqual({ inUsdPerMtok: 3, outUsdPerMtok: 15 })
    // An unpriced model must never under-count → falls back to the dearest tier.
    expect(priceFor('some-future-model')).toEqual(priceFor('claude-opus-4-8'))
  })

  it('estimates cost in USD micros = tokens × usdPerMtok, per side', () => {
    // 1000 in + 500 out on Sonnet: 1000×3 + 500×15 = 3000 + 7500 = 10500 micros = $0.0105
    expect(estimateCostMicros('claude-sonnet-5', 1000, 500)).toBe(10_500n)
    // Opus is dearer: 1000×15 + 500×75 = 15000 + 37500 = 52500 micros
    expect(estimateCostMicros('claude-opus-4-8', 1000, 500)).toBe(52_500n)
    // Negative/garbage token counts clamp to 0 (never a negative charge).
    expect(estimateCostMicros('claude-sonnet-5', -5, 0)).toBe(0n)
  })

  it('a $50 cap is 50,000,000 micros; 0 = block all (fails closed), negative = disabled', () => {
    expect(capMicros(50)).toBe(50_000_000n)
    // A misread "$0 cap" must fail CLOSED (block all), never "unlimited".
    expect(capMicros(0)).toBe(0n)
    // Only an explicit negative is the "no cap" sentinel (unreachable via the
    // nonnegative env schema — so the guardrail can't be typo'd off).
    expect(capMicros(-1)).toBeNull()
  })

  it('is over the cap only at/above it; $0 blocks all, negative never blocks', () => {
    expect(isOverCap(49_999_999n, 50)).toBe(false)
    expect(isOverCap(50_000_000n, 50)).toBe(true) // exactly at the cap → stop
    expect(isOverCap(60_000_000n, 50)).toBe(true)
    expect(isOverCap(0n, 0)).toBe(true) // $0 cap blocks all spend
    expect(isOverCap(10n ** 12n, -1)).toBe(false) // disabled → never blocks
  })
})
