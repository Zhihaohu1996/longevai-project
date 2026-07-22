/**
 * Consent service — the shared "does this resident currently consent to X?"
 * check. Used by the consent endpoints AND, critically, by the AI layer: an
 * INTL_TRANSFER_AI consent must exist before a resident's data may be sent to
 * Anthropic (LFPDPPP international-transfer requirement; roadmap Fase 3/5).
 *
 * "Active" = a granted consent of that type with no revocation (ARCO right to
 * withdraw). We take the latest row per type as the current state.
 */
import { ConsentType } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'

/** Is there an active (granted, not revoked) consent of this type? */
export async function hasActiveConsent(
  orgId: string,
  residentId: string,
  type: ConsentType,
): Promise<boolean> {
  const latest = await prisma.consent.findFirst({
    where: { orgId, residentId, type },
    orderBy: { grantedAt: 'desc' },
    select: { revokedAt: true },
  })
  return latest != null && latest.revokedAt == null
}

/**
 * Do ALL non-discharged residents in the org hold an active consent of this
 * type? Gate for org-wide AI: an aggregate that names every resident may only
 * go to the model if every named resident consented to the transfer.
 */
export async function allResidentsConsent(orgId: string, type: ConsentType): Promise<boolean> {
  const residents = await prisma.resident.findMany({
    where: { orgId, dischargedAt: null },
    select: { id: true },
  })
  if (residents.length === 0) return false
  for (const r of residents) {
    if (!(await hasActiveConsent(orgId, r.id, type))) return false
  }
  return true
}

/** Current status of every consent type for a resident (for the UI + report). */
export async function consentStatus(
  orgId: string,
  residentId: string,
): Promise<Record<ConsentType, { granted: boolean; grantedAt: Date | null; grantedByName: string | null; revokedAt: Date | null; id: string | null }>> {
  const rows = await prisma.consent.findMany({
    where: { orgId, residentId },
    orderBy: { grantedAt: 'desc' },
    select: { id: true, type: true, grantedAt: true, grantedByName: true, revokedAt: true },
  })
  const out = {} as Record<ConsentType, { granted: boolean; grantedAt: Date | null; grantedByName: string | null; revokedAt: Date | null; id: string | null }>
  for (const type of Object.values(ConsentType)) {
    const latest = rows.find((r) => r.type === type) // rows are newest-first
    out[type] = latest
      ? { granted: latest.revokedAt == null, grantedAt: latest.grantedAt, grantedByName: latest.grantedByName, revokedAt: latest.revokedAt, id: latest.id }
      : { granted: false, grantedAt: null, grantedByName: null, revokedAt: null, id: null }
  }
  return out
}
