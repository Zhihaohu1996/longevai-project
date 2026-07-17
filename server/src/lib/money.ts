/**
 * Money — the single source of truth for currency in LongevAI.
 *
 * RULES (do not work around these):
 *   1. Amounts are ALWAYS `bigint` centavos. 1 MXN = 100 centavos.
 *   2. Never use `number` / float for money math. 0.1 + 0.2 !== 0.3, and a
 *      cost-per-resident report that drifts by a centavo is a bug we cannot
 *      explain to a finance auditor.
 *   3. `number` only ever appears at the display edge, and even then we hand
 *      Intl a decimal *string* so large values keep full precision.
 *
 * The frontend has a mirrored copy at src/lib/money.js — keep them in sync.
 */

export type Lang = 'es' | 'en'

const LOCALE: Record<Lang, string> = {
  es: 'es-MX',
  en: 'en-US',
}

/** Matches an optionally-signed decimal with at most 2 fraction digits. */
const DECIMAL_RE = /^(-)?(\d+)(?:\.(\d{1,2}))?$/

/**
 * Parse a peso amount into centavos.
 *
 * Prefer passing a string ("1234.56"). A `number` is accepted for convenience
 * but is rounded to 2dp first, which can surprise you at float boundaries —
 * never round-trip money through `number`.
 *
 * @throws RangeError on a malformed amount or more than 2 decimal places.
 */
export function pesosToCentavos(amount: string | number): bigint {
  const raw = typeof amount === 'number' ? amount.toFixed(2) : amount.trim()

  const m = DECIMAL_RE.exec(raw)
  if (!m) {
    throw new RangeError(
      `Invalid peso amount: ${JSON.stringify(amount)} (expected e.g. "1234.56", max 2 decimals)`,
    )
  }

  const negative = m[1] === '-'
  const whole = BigInt(m[2]!)
  const frac = BigInt((m[3] ?? '').padEnd(2, '0'))
  const total = whole * 100n + frac

  return negative ? -total : total
}

/** Render centavos as a plain decimal string ("123456" -> "1234.56"). No symbol. */
export function centavosToDecimalString(centavos: bigint): string {
  const negative = centavos < 0n
  const abs = negative ? -centavos : centavos
  const whole = abs / 100n
  const frac = abs % 100n
  return `${negative ? '-' : ''}${whole}.${frac.toString().padStart(2, '0')}`
}

/**
 * Format centavos for display, e.g. `formatMXN(123456n, 'es')` -> "$1,234.56 MXN".
 *
 * We use `currencyDisplay: 'narrowSymbol'` so both locales render a bare "$"
 * (en-US would otherwise emit "MX$"), then append an explicit "MXN" so the
 * amount is unambiguous in either language.
 */
export function formatMXN(centavos: bigint, lang: Lang = 'es'): string {
  const nf = new Intl.NumberFormat(LOCALE[lang], {
    style: 'currency',
    currency: 'MXN',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  // Intl accepts a string here (ES2023), which preserves precision beyond
  // Number.MAX_SAFE_INTEGER — bigint centavos can legitimately exceed it.
  return `${nf.format(centavosToDecimalString(centavos) as unknown as number)} MXN`
}

/** Sum with no precision loss. */
export function sumCentavos(values: readonly bigint[]): bigint {
  return values.reduce((acc, v) => acc + v, 0n)
}

/**
 * Percentage of an amount, rounded half-up to the nearest centavo.
 * `percentOf(10000n, 15)` -> 1500n (15% of $100.00 is $15.00).
 */
export function percentOf(centavos: bigint, percent: number): bigint {
  if (!Number.isFinite(percent)) throw new RangeError(`Invalid percent: ${percent}`)
  // Scale to keep the arithmetic in bigint: percent * 100 as an integer.
  const scaled = BigInt(Math.round(percent * 100))
  const numerator = centavos * scaled
  return roundedDiv(numerator, 10_000n)
}

/** Integer division rounding half away from zero (matches finance convention). */
function roundedDiv(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n
  const a = numerator < 0n ? -numerator : numerator
  const b = denominator < 0n ? -denominator : denominator
  const q = (a + b / 2n) / b
  return negative ? -q : q
}
