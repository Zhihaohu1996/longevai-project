// The server sends money as decimal STRINGS in centavos precision (e.g.
// "202000.00") — BigInt is not JSON-safe. Here we only format for display.

const LOCALE = { es: 'es-MX', en: 'en-US' }

/** Format a decimal-string amount (MXN) for display, e.g. "$202,000.00 MXN". */
export function formatMXN(decimalString, lang = 'es') {
  const n = Number(decimalString ?? 0)
  const s = new Intl.NumberFormat(LOCALE[lang] ?? 'es-MX', {
    style: 'currency',
    currency: 'MXN',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
  return `${s} MXN`
}

/** Compact form for tight tiles: "$202,000" (no decimals, no MXN suffix). */
export function formatMXNCompact(decimalString, lang = 'es') {
  const n = Number(decimalString ?? 0)
  return new Intl.NumberFormat(LOCALE[lang] ?? 'es-MX', {
    style: 'currency',
    currency: 'MXN',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  }).format(n)
}
