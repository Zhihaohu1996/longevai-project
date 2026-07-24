import { prisma } from './prisma.js'

/**
 * The facility's "today" — the date as seen in the ORGANIZATION's timezone,
 * materialized as a UTC-midnight Date (the shape @db.Date columns store).
 *
 * Why: plain UTC "today" flips at 18:00 local for a UTC-6 facility, so during
 * the actual dinner service the kitchen would read TOMORROW's menu (the
 * zero-tolerance dinner conflict would vanish exactly when dinner is served)
 * and dinner intake recorded after 18:00 would land on the wrong date.
 */

const tzCache = new Map<string, string>()

/** The org's IANA timezone (cached — it changes essentially never). */
export async function orgTimezone(orgId: string): Promise<string> {
  const hit = tzCache.get(orgId)
  if (hit) return hit
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { timezone: true } })
  const tz = org?.timezone || 'UTC'
  tzCache.set(orgId, tz)
  return tz
}

/** Pure: the date-only (UTC midnight) of `now` as seen in `timeZone`. */
export function dateOnlyInTz(now: Date, timeZone: string): Date {
  let ymd: string
  try {
    // en-CA formats as YYYY-MM-DD.
    ymd = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    ymd = now.toISOString().slice(0, 10) // unknown timezone → fall back to UTC
  }
  return new Date(`${ymd}T00:00:00.000Z`)
}

/** The facility's current business date for an org. */
export async function orgToday(orgId: string, now = new Date()): Promise<Date> {
  return dateOnlyInTz(now, await orgTimezone(orgId))
}
