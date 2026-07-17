// Maps a server Role (enum code) to the dashboard route that role lands on
// after login, and — DEV ONLY — the seeded account behind each quick-access
// button. The role codes must match the Prisma `Role` enum on the server.

export const ROLE_ROUTE = {
  OWNER: '/hub',
  CEO: '/dashboard/ceo',
  GERONTOLOGIST: '/dashboard/gerontologist',
  GERIATRICIAN: '/dashboard/geriatrician',
  FAMILY_DOCTOR: '/dashboard/family-doctor',
  PSYCHOLOGIST: '/dashboard/psychologist',
  PHYSIOTHERAPIST: '/dashboard/physiotherapist',
  NUTRITIONIST: '/dashboard/nutritionist',
  CHEF: '/dashboard/chef',
  NURSE: '/dashboard/nursing',
  FINANCE: '/dashboard/finance',
  FAMILY: '/dashboard/family',
  RESIDENT: '/dashboard/patient-portal',
}

export function routeForRole(role) {
  return ROLE_ROUTE[role] ?? '/hub'
}

// The role a given dashboard route belongs to, used by the route guard to keep
// a user out of a dashboard that is not theirs (OWNER bypasses).
export const ROUTE_ROLE = {
  ceo: 'CEO',
  gerontologist: 'GERONTOLOGIST',
  geriatrician: 'GERIATRICIAN',
  'family-doctor': 'FAMILY_DOCTOR',
  psychologist: 'PSYCHOLOGIST',
  physiotherapist: 'PHYSIOTHERAPIST',
  nutritionist: 'NUTRITIONIST',
  chef: 'CHEF',
  nursing: 'NURSE',
  finance: 'FINANCE',
  family: 'FAMILY',
  'patient-portal': 'RESIDENT',
}

// --- DEV ONLY -------------------------------------------------------------
// Seeded accounts (see server/prisma/seed.ts). These power the quick-access
// buttons on the login screen and only render when import.meta.env.DEV.
export const DEV_PASSWORD = 'Longevai#Dev2026'
export const DEV_ACCOUNTS = {
  gerontologist: 'gerontologo@longevai.test',
  geriatrician: 'geriatra@longevai.test',
  'family-doctor': 'medico@longevai.test',
  psychologist: 'psicologo@longevai.test',
  physiotherapist: 'fisio@longevai.test',
  nutritionist: 'nutriologo@longevai.test',
  chef: 'chef@longevai.test',
  nursing: 'enfermeria@longevai.test',
  ceo: 'ceo@longevai.test',
  finance: 'finanzas@longevai.test',
  family: 'family@longevai.test',
}
