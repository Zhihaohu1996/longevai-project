import { describe, it, expect } from 'vitest'
import { dateOnlyInTz } from '../src/lib/business-date.js'

/**
 * The facility business date is what keeps the dinner service on TODAY's menu:
 * plain UTC flips to tomorrow at 18:00 local for a UTC-6 home.
 */

describe('dateOnlyInTz', () => {
  it('keeps the local date during the evening service window (UTC-6)', () => {
    // 19:30 in Mexico City = 01:30 UTC of the NEXT day.
    const dinnerTime = new Date('2026-07-24T01:30:00.000Z')
    expect(dateOnlyInTz(dinnerTime, 'America/Mexico_City').toISOString()).toBe('2026-07-23T00:00:00.000Z')
  })

  it('matches UTC when the local day agrees', () => {
    const noonLocal = new Date('2026-07-23T18:00:00.000Z') // 12:00 in Mexico City
    expect(dateOnlyInTz(noonLocal, 'America/Mexico_City').toISOString()).toBe('2026-07-23T00:00:00.000Z')
  })

  it('crosses the OTHER way for UTC-positive zones', () => {
    // 08:00 in Tokyo (UTC+9) on the 24th is 23:00 UTC on the 23rd.
    const morningTokyo = new Date('2026-07-23T23:00:00.000Z')
    expect(dateOnlyInTz(morningTokyo, 'Asia/Tokyo').toISOString()).toBe('2026-07-24T00:00:00.000Z')
  })

  it('falls back to the UTC date for an unknown timezone', () => {
    const t = new Date('2026-07-24T01:30:00.000Z')
    expect(dateOnlyInTz(t, 'Not/AZone').toISOString()).toBe('2026-07-24T00:00:00.000Z')
  })
})
