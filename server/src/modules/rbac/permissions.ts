import { Role } from '@prisma/client'

/**
 * RBAC — the authoritative permission matrix.
 *
 * This module is PURE and unit-tested. The React app's role/URL is a UI hint
 * with zero authority; every API route independently enforces what is declared
 * here. Principle: least privilege — the chef never sees a clinical record, a
 * family member never sees anyone but their own relative.
 *
 * Week 1 covers the entities that exist today. Week 2 adds medication:*,
 * meal:*, alert:*, note:*, incident:* as those models land.
 */

export const PERMISSIONS = [
  'org:read',

  'user:read',
  'user:write',

  'resident:read',
  'resident:write',
  'resident:create',

  'vitals:read',
  'vitals:write',

  'alert:read',
  'alert:write',

  'meal:read',
  'meal:write',

  'medication:read',
  'medication:write',

  'incident:read',
  'incident:write',

  'assessment:read',
  'assessment:write',

  // Shared team notes on a resident (cross-discipline observations).
  'note:read',
  'note:write',

  // The 16-week "Modelo Plenitud" care cycle: read the current week/phase/
  // milestones; write = start/renew a cycle and complete milestones.
  'carecycle:read',
  'carecycle:write',

  // Module 6 — Personalized Schedule / Agenda: read a resident's / the org's
  // sessions; write = schedule, reschedule, complete or cancel a session.
  'session:read',
  'session:write',

  // Family Portal messaging — the family ↔ care-team thread for a resident.
  // Read = see the thread; write = post a message or reply.
  'message:read',
  'message:write',

  // Family Portal visit scheduler — read a resident's visit requests; write =
  // the family requests a visit, the care team confirms/declines it.
  'visit:read',
  'visit:write',

  // Family Portal "Moments Gallery" — read a resident's moments; write = the care
  // team curates a moment (team-curated per leadership; family reads only).
  'media:read',
  'media:write',

  // Smart kitchen (Module 7): the dish catalog, dietary restrictions and the
  // cross-validated menu matrix. The CHEF holds menu:read — the kitchen MUST
  // see the allergen flags — while menu:write (design menus, capture
  // restrictions) belongs to nutrition and the care coordinators.
  'menu:read',
  'menu:write',

  // Kitchen stock counts. Reads travel with menu:read; the WRITE is the chef's
  // one write surface — the doc has the kitchen reconciling inventory daily.
  'inventory:write',

  // Staff-only surfaces. FAMILY/RESIDENT hold resident:read for their OWN
  // record, but must never reach the clinical report or the org-grounded
  // copilot — those reveal raw alerts/vitals/meds the family-safe wellness
  // boundary deliberately withholds.
  'report:read',
  'copilot:ask',

  // LFPDPPP consent capture (§9). Read = verify a resident's consent status;
  // write = record/revoke it (an admission/coordination task).
  'consent:read',
  'consent:write',

  'finance:read',
  'finance:write',

  'audit:read',
] as const

export type Permission = (typeof PERMISSIONS)[number]

/**
 * Roles whose reads are limited to residents explicitly linked to them via
 * ResidentAccess. Everyone else is scoped to the organization.
 */
export const RESIDENT_SCOPED_ROLES: ReadonlySet<Role> = new Set([Role.FAMILY, Role.RESIDENT])

// Alerts are the cross-role backbone: every clinical reader sees them, so a
// conflict raised in one discipline surfaces on the others' panels. Meal-intake
// reads travel with the clinical context too (low intake drives conflicts).
const CLINICAL_READER: Permission[] = ['org:read', 'resident:read', 'vitals:read', 'alert:read', 'meal:read', 'medication:read', 'incident:read', 'assessment:read', 'note:read', 'carecycle:read', 'session:read', 'message:read', 'visit:read', 'media:read', 'menu:read', 'report:read', 'copilot:ask', 'consent:read']

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  // Bootstrap/admin. The only role that may create staff accounts.
  [Role.OWNER]: [...PERMISSIONS],

  // Reads org-wide aggregates + cross-role alerts. Deliberately read-only.
  [Role.CEO]: ['org:read', 'resident:read', 'vitals:read', 'alert:read', 'meal:read', 'medication:read', 'incident:read', 'assessment:read', 'note:read', 'carecycle:read', 'session:read', 'message:read', 'visit:read', 'media:read', 'menu:read', 'report:read', 'copilot:ask', 'consent:read', 'finance:read', 'audit:read'],

  // Coordinates the whole care team — owns admissions (captures consent), the
  // agenda and the care cycle, and may add team notes. Prescribing is NOT a
  // coordinator right: leadership pins medication authority to the Geriatrician
  // and Family Doctor, so no medication:write here.
  [Role.GERONTOLOGIST]: [...CLINICAL_READER, 'resident:write', 'resident:create', 'vitals:write', 'alert:write', 'incident:write', 'assessment:write', 'consent:write', 'note:write', 'carecycle:write', 'session:write', 'menu:write', 'message:write', 'visit:write', 'media:write'],

  // Deepest clinical authority — prescribes; produces the 16-week cycle report.
  [Role.GERIATRICIAN]: [...CLINICAL_READER, 'resident:write', 'vitals:write', 'alert:write', 'incident:write', 'assessment:write', 'medication:write', 'note:write', 'carecycle:write', 'session:write'],

  [Role.FAMILY_DOCTOR]: [...CLINICAL_READER, 'resident:write', 'vitals:write', 'alert:write', 'incident:write', 'assessment:write', 'medication:write', 'note:write', 'session:write'],

  // Specialists: read resident context + alerts, write within their own domain
  // (their assessments — GDS/WHOQOL for psychology, TUG for physio, BMI for
  // nutrition) + team notes + their own scheduled sessions (Module 6 agenda).
  [Role.PSYCHOLOGIST]: [...CLINICAL_READER, 'assessment:write', 'note:write', 'session:write'],
  [Role.PHYSIOTHERAPIST]: [...CLINICAL_READER, 'vitals:write', 'assessment:write', 'note:write', 'session:write'],
  // Nutrition owns meal-adherence data AND the menu/restriction design.
  [Role.NUTRITIONIST]: [...CLINICAL_READER, 'vitals:write', 'meal:write', 'assessment:write', 'note:write', 'menu:write', 'inventory:write', 'session:write'],

  // Kitchen. No clinical record access — menus/allergens + who is/ isn't
  // eating. inventory:write is the chef's one write: daily stock counts.
  [Role.CHEF]: ['org:read', 'resident:read', 'meal:read', 'menu:read', 'inventory:write'],

  // Highest-frequency data entry point: vitals, meals, incidents. May raise and
  // acknowledge alerts, and log team notes.
  [Role.NURSE]: [...CLINICAL_READER, 'vitals:write', 'meal:write', 'alert:write', 'incident:write', 'note:write', 'session:write', 'message:write', 'visit:write', 'media:write'],

  [Role.FINANCE]: ['org:read', 'finance:read', 'finance:write'],

  // Scoped by RESIDENT_SCOPED_ROLES to their own relative only. May message the
  // care team, request visits, and view the moments gallery (team-curated, so no
  // media:write) for their relative.
  [Role.FAMILY]: ['resident:read', 'message:read', 'message:write', 'visit:read', 'visit:write', 'media:read'],

  // Self-service portal: their own wellness + their own 16-week cycle journey.
  // Resident-scoped (ResidentAccess self-link), so confined to their own record.
  [Role.RESIDENT]: ['resident:read', 'vitals:read', 'carecycle:read'],
}

/** Does this role hold this permission? */
export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}

/** All permissions for a role (useful for the /auth/me payload). */
export function permissionsFor(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role]
}

/** Is this role limited to explicitly-linked residents? */
export function isResidentScoped(role: Role): boolean {
  return RESIDENT_SCOPED_ROLES.has(role)
}
