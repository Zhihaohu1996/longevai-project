import { describe, it, expect } from 'vitest'
import {
  pesosToCentavos,
  centavosToDecimalString,
  formatMXN,
  sumCentavos,
  percentOf,
} from '../src/lib/money.js'

describe('pesosToCentavos', () => {
  it('parses common amounts', () => {
    expect(pesosToCentavos('1234.56')).toBe(123456n)
    expect(pesosToCentavos('1234.5')).toBe(123450n)
    expect(pesosToCentavos('1234')).toBe(123400n)
    expect(pesosToCentavos('0.01')).toBe(1n)
    expect(pesosToCentavos('0')).toBe(0n)
  })

  it('handles negatives', () => {
    expect(pesosToCentavos('-12.34')).toBe(-1234n)
    expect(pesosToCentavos('-0.01')).toBe(-1n)
  })

  it('rejects malformed input rather than guessing', () => {
    expect(() => pesosToCentavos('1.234')).toThrow(RangeError) // 3 decimals
    expect(() => pesosToCentavos('abc')).toThrow(RangeError)
    expect(() => pesosToCentavos('')).toThrow(RangeError)
    expect(() => pesosToCentavos('1,234.56')).toThrow(RangeError) // pre-formatted
  })

  it('accepts numbers but rounds to 2dp', () => {
    expect(pesosToCentavos(1234.56)).toBe(123456n)
    expect(pesosToCentavos(0.1)).toBe(10n)
  })
})

describe('float safety (the reason this module exists)', () => {
  it('0.1 + 0.2 === 0.3 in centavos, unlike float', () => {
    // The float trap we are avoiding:
    expect(0.1 + 0.2).not.toBe(0.3)

    // Centavos arithmetic is exact:
    const sum = pesosToCentavos('0.10') + pesosToCentavos('0.20')
    expect(sum).toBe(pesosToCentavos('0.30'))
  })

  it('survives amounts beyond Number.MAX_SAFE_INTEGER', () => {
    const huge = pesosToCentavos('123456789012345678.99')
    expect(centavosToDecimalString(huge)).toBe('123456789012345678.99')
    expect(formatMXN(huge, 'es')).toBe('$123,456,789,012,345,678.99 MXN')
  })
})

describe('centavosToDecimalString', () => {
  it('always renders two decimals', () => {
    expect(centavosToDecimalString(123456n)).toBe('1234.56')
    expect(centavosToDecimalString(1n)).toBe('0.01')
    expect(centavosToDecimalString(100n)).toBe('1.00')
    expect(centavosToDecimalString(0n)).toBe('0.00')
    expect(centavosToDecimalString(-1234n)).toBe('-12.34')
  })
})

describe('formatMXN', () => {
  it('renders an unambiguous MXN amount in both languages', () => {
    expect(formatMXN(123456n, 'es')).toBe('$1,234.56 MXN')
    expect(formatMXN(123456n, 'en')).toBe('$1,234.56 MXN')
  })

  it('defaults to Spanish (the product default)', () => {
    expect(formatMXN(123456n)).toBe('$1,234.56 MXN')
  })

  it('formats zero and negatives', () => {
    expect(formatMXN(0n, 'es')).toBe('$0.00 MXN')
    expect(formatMXN(-123456n, 'en')).toBe('-$1,234.56 MXN')
  })

  it('renders the demo revenue figure correctly', () => {
    // $318,000 MXN/month from the sales demo.
    expect(formatMXN(pesosToCentavos('318000'), 'es')).toBe('$318,000.00 MXN')
  })
})

describe('sumCentavos', () => {
  it('sums exactly', () => {
    expect(sumCentavos([100n, 250n, 1n])).toBe(351n)
    expect(sumCentavos([])).toBe(0n)
  })
})

describe('percentOf', () => {
  it('computes rounded percentages', () => {
    expect(percentOf(10000n, 15)).toBe(1500n) // 15% of $100.00
    expect(percentOf(10000n, 32)).toBe(3200n) // the demo's 32% net margin
    expect(percentOf(0n, 50)).toBe(0n)
  })

  it('rounds half away from zero', () => {
    // 1% of $0.05 = 0.05 centavos -> rounds to 0
    expect(percentOf(5n, 1)).toBe(0n)
    // 50% of $0.01 = 0.5 centavos -> rounds away from zero to 1
    expect(percentOf(1n, 50)).toBe(1n)
  })
})
