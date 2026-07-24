/**
 * Synthetic seed data.
 *
 * Everything here is FAKE and every resident is written with isSynthetic=true.
 * This is what the pilot runs on for the entire 3-week sprint (roadmap §9);
 * real residents are admitted only after the minimum-protection gate passes.
 *
 * Run: npm run db:seed   (or npm run db:reset for a clean slate)
 */
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  PrismaClient, Role, Language, RiskLevel, VitalType, ConsentType, MealType,
  IncidentType, IncidentSeverity, IncidentStatus, AssessmentType, NoteArea,
  CareCycleStatus, CareMilestoneType, RestrictionType, DishTexture,
  FinanceKind, FinanceCategory, SessionType, SessionStatus, MessageCategory, VisitStatus, MediaCategory,
} from '@prisma/client'
import { hashPassword } from '../src/modules/auth/password.js'
import { dateOnlyInTz } from '../src/lib/business-date.js'
import { DEFAULT_MILESTONES, MILESTONE_CATALOG } from '../src/modules/carecycle/service.js'

// Load .env when run directly (`npm run db:seed`). A no-op when the caller
// (`prisma migrate reset`) has already populated the environment. Must run
// before PrismaClient is constructed — it reads DATABASE_URL at construction.
const envPath = fileURLToPath(new URL('../.env', import.meta.url))
if (!process.env.DATABASE_URL && existsSync(envPath)) process.loadEnvFile(envPath)

const prisma = new PrismaClient()

// Dev-only. Real accounts are created by the OWNER bootstrap, never seeded.
const DEV_PASSWORD = process.env.SEED_PASSWORD ?? 'Longevai#Dev2026'

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed demo users into production. Use the OWNER bootstrap instead.')
    process.exit(1)
  }

  console.log('Seeding synthetic data...')

  const org = await prisma.organization.upsert({
    where: { slug: 'san-angel' },
    update: {},
    create: {
      name: 'Residencia Geriátrica San Ángel',
      slug: 'san-angel',
      timezone: 'America/Mexico_City',
      currency: 'MXN',
    },
  })

  const passwordHash = await hashPassword(DEV_PASSWORD)

  const staff: Array<{ email: string; fullName: string; role: Role; language: Language }> = [
    { email: 'owner@longevai.test', fullName: 'Ana Owner', role: Role.OWNER, language: Language.ES },
    { email: 'ceo@longevai.test', fullName: 'Carlos Director', role: Role.CEO, language: Language.ES },
    { email: 'gerontologo@longevai.test', fullName: 'Dra. M. García', role: Role.GERONTOLOGIST, language: Language.ES },
    { email: 'geriatra@longevai.test', fullName: 'Dr. C. Reyes', role: Role.GERIATRICIAN, language: Language.ES },
    { email: 'medico@longevai.test', fullName: 'Dr. A. Fuentes', role: Role.FAMILY_DOCTOR, language: Language.ES },
    { email: 'psicologo@longevai.test', fullName: 'Dr. R. Vargas', role: Role.PSYCHOLOGIST, language: Language.ES },
    { email: 'fisio@longevai.test', fullName: 'Lic. P. Torres', role: Role.PHYSIOTHERAPIST, language: Language.ES },
    { email: 'nutriologo@longevai.test', fullName: 'Lic. L. Castillo', role: Role.NUTRITIONIST, language: Language.ES },
    { email: 'chef@longevai.test', fullName: 'Chef J. Mendoza', role: Role.CHEF, language: Language.ES },
    { email: 'enfermeria@longevai.test', fullName: 'Enf. S. Ramírez', role: Role.NURSE, language: Language.ES },
    { email: 'finanzas@longevai.test', fullName: 'Lic. D. Herrera', role: Role.FINANCE, language: Language.ES },
    // One English-language user so the bilingual path is exercised by default.
    { email: 'family@longevai.test', fullName: 'Jane Morales', role: Role.FAMILY, language: Language.EN },
    { email: 'residente@longevai.test', fullName: 'Elena Morales', role: Role.RESIDENT, language: Language.ES },
  ]

  const users = new Map<Role, string>()
  for (const s of staff) {
    const u = await prisma.user.upsert({
      where: { orgId_email: { orgId: org.id, email: s.email } },
      update: { fullName: s.fullName, role: s.role, language: s.language },
      create: { orgId: org.id, passwordHash, ...s },
    })
    users.set(s.role, u.id)
  }

  // --- Residents (all synthetic) --------------------------------------------
  const residents = [
    { firstName: 'Elena', lastName: 'Morales', room: '12', birthDate: '1947-04-18', riskLevel: RiskLevel.YELLOW },
    { firstName: 'Rosa', lastName: 'Jiménez', room: '07', birthDate: '1941-11-02', riskLevel: RiskLevel.GREEN },
    { firstName: 'Miguel', lastName: 'Santos', room: '15', birthDate: '1939-06-25', riskLevel: RiskLevel.RED },
  ]

  const nurseId = users.get(Role.NURSE)!
  const createdResidents: string[] = []

  for (const r of residents) {
    const existing = await prisma.resident.findFirst({
      where: { orgId: org.id, firstName: r.firstName, lastName: r.lastName },
    })
    const resident =
      existing ??
      (await prisma.resident.create({
        data: {
          orgId: org.id,
          firstName: r.firstName,
          lastName: r.lastName,
          birthDate: new Date(r.birthDate),
          room: r.room,
          admittedAt: new Date('2025-09-15'),
          riskLevel: r.riskLevel,
          isSynthetic: true, // <- the safety control. Never flip this in seed.
          profile: { typology: 'Reflexiva-Social', autonomy: 'partial' },
        },
      }))
    createdResidents.push(resident.id)

    // LFPDPPP consents so the pilot can exercise the consent gate — including
    // INTL_TRANSFER_AI (required before a resident's data may reach Claude).
    for (const type of [ConsentType.PRIVACY_NOTICE, ConsentType.DATA_PROCESSING, ConsentType.INTL_TRANSFER_AI]) {
      const has = await prisma.consent.findFirst({ where: { residentId: resident.id, type } })
      if (!has) {
        await prisma.consent.create({
          data: {
            orgId: org.id,
            residentId: resident.id,
            type,
            grantedAt: new Date('2025-09-15'),
            grantedByName: `${r.firstName} ${r.lastName} (representante legal)`,
          },
        })
      }
    }
  }

  // --- Vital signs: 30 days of plausible readings ---------------------------
  const firstResident = createdResidents[0]!
  const existingVitals = await prisma.vitalSign.count({ where: { residentId: firstResident } })

  if (existingVitals === 0) {
    const rows: Array<{
      orgId: string
      residentId: string
      type: VitalType
      value: number
      unit: string
      measuredAt: Date
      recordedById: string
    }> = []

    // Cap the newest regular reading at 1h ago, so the day=0 point is never in
    // the FUTURE (its 08:00 UTC slot hasn't happened yet when the seed runs
    // before 08:00 UTC) and always sits BEFORE the demo hypoglycemia point
    // below — otherwise a normal 08:00 reading would mask Elena's WARNING and
    // the demo baseline would silently drop from 2 open alerts to 1.
    const nowMs = Date.now()
    const newestRegularMs = nowMs - 60 * 60 * 1000
    for (const residentId of createdResidents) {
      for (let day = 30; day >= 0; day--) {
        const slot = new Date()
        slot.setUTCDate(slot.getUTCDate() - day)
        slot.setUTCHours(8, 0, 0, 0)
        const at = new Date(Math.min(slot.getTime(), newestRegularMs))

        // Deterministic pseudo-variation (no Math.random: a reproducible seed
        // means a wipe+reseed produces identical charts, which makes the
        // wipe-verify gate meaningful).
        const wobble = ((day * 7919) % 13) - 6

        rows.push(
          { orgId: org.id, residentId, type: VitalType.BP_SYSTOLIC, value: 128 + wobble, unit: 'mmHg', measuredAt: at, recordedById: nurseId },
          { orgId: org.id, residentId, type: VitalType.BP_DIASTOLIC, value: 78 + (wobble % 5), unit: 'mmHg', measuredAt: at, recordedById: nurseId },
          { orgId: org.id, residentId, type: VitalType.GLUCOSE, value: 105 + wobble * 2, unit: 'mg/dL', measuredAt: at, recordedById: nurseId },
          { orgId: org.id, residentId, type: VitalType.SPO2, value: 96 + (wobble % 3), unit: '%', measuredAt: at, recordedById: nurseId },
          { orgId: org.id, residentId, type: VitalType.HEART_RATE, value: 72 + wobble, unit: 'bpm', measuredAt: at, recordedById: nurseId },
        )
      }
    }
    await prisma.vitalSign.createMany({ data: rows })

    // Demo touch: give Elena a recent low glucose (later than the 08:00 series)
    // so the conflict engine flags a SECOND resident — a WARNING, distinct from
    // Miguel's CRITICAL — making the "needs attention" view feel alive.
    const elenaId = createdResidents[0]!
    // 30 min ago: strictly newer than every regular reading (capped at 1h ago
    // above) yet never in the future, so this is ALWAYS Elena's latest glucose
    // regardless of the time of day the seed runs. An in-range companion at
    // -45 min shares whatever weekly bucket the demo dip lands in, so the
    // 4-quadrant "clinical" score dips (≈50) but never collapses to 0.
    await prisma.vitalSign.createMany({
      data: [
        { orgId: org.id, residentId: elenaId, type: VitalType.GLUCOSE, value: 98, unit: 'mg/dL', measuredAt: new Date(nowMs - 45 * 60 * 1000), recordedById: nurseId },
        { orgId: org.id, residentId: elenaId, type: VitalType.GLUCOSE, value: 62, unit: 'mg/dL', measuredAt: new Date(nowMs - 30 * 60 * 1000), recordedById: nurseId },
      ],
    })
    console.log(`  ${rows.length + 2} vital sign readings`)
  }

  // --- Care coordination inputs (Week 2): medications + meal adherence ------
  // Miguel (createdResidents[2], RED) is deliberately set up to TRIGGER the
  // flagship conflict rule: metformin 850mg + sustained low meal intake ->
  // hypoglycemia-risk alert. The other two eat well and aren't on metformin, so
  // the rule stays specific (fires for Miguel only). Values are deterministic —
  // a wipe+reseed reproduces the exact same alert.
  const miguelId = createdResidents[2]!

  const existingMeds = await prisma.medication.count()
  if (existingMeds === 0) {
    await prisma.medication.create({
      data: {
        orgId: org.id,
        residentId: miguelId,
        code: 'METFORMIN',
        name: 'Metformina 850 mg',
        doseMg: 850,
        frequencyPerDay: 2,
        route: 'oral',
        startedAt: new Date('2025-10-01'),
        isActive: true,
      },
    })
    console.log('  1 medication (Miguel: metformin 850mg)')
  }

  const existingMeals = await prisma.mealAdherence.count()
  if (existingMeals === 0) {
    const mealTypes: MealType[] = [MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER]
    const mealRows: Array<{
      orgId: string
      residentId: string
      date: Date
      mealType: MealType
      percent: number
      recordedById: string
    }> = []

    for (const residentId of createdResidents) {
      // Miguel eats poorly (~47% avg -> CRITICAL); the others eat well (~90%).
      const base = residentId === miguelId ? 42 : 85
      for (let day = 5; day >= 0; day--) {
        const d = new Date()
        d.setUTCDate(d.getUTCDate() - day)
        const dateOnly = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
        mealTypes.forEach((mealType, i) => {
          // Deterministic wobble (no Math.random) so reseeds are identical.
          const percent = base + ((day + i) % 3) * 5
          mealRows.push({ orgId: org.id, residentId, date: dateOnly, mealType, percent, recordedById: nurseId })
        })
      }
    }
    await prisma.mealAdherence.createMany({ data: mealRows })
    console.log(`  ${mealRows.length} meal-adherence records`)
  }

  // --- Safety incidents (Week 2) — a small, realistic mix across statuses ---
  const existingIncidents = await prisma.incident.count()
  if (existingIncidents === 0) {
    const daysAgo = (n: number, h = 9) => {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() - n)
      d.setUTCHours(h, 0, 0, 0)
      return d
    }
    const elena = createdResidents[0]!
    const rosa = createdResidents[1]!
    const miguel = createdResidents[2]!

    await prisma.incident.createMany({
      data: [
        {
          orgId: org.id, residentId: miguel, type: IncidentType.FALL, severity: IncidentSeverity.MODERATE,
          status: IncidentStatus.OPEN, occurredAt: daysAgo(1, 22),
          location: 'Habitación 15', reportedById: nurseId,
          description: 'Caída al levantarse de la cama durante la noche. Sin pérdida de conciencia; refiere dolor en cadera derecha. Se solicita valoración médica.',
        },
        {
          orgId: org.id, residentId: elena, type: IncidentType.SKIN_INJURY, severity: IncidentSeverity.MINOR,
          status: IncidentStatus.REVIEWING, occurredAt: daysAgo(2, 16),
          location: 'Comedor', reportedById: nurseId,
          description: 'Escoriación leve en antebrazo izquierdo al recargarse en la mesa. Curación simple realizada; en seguimiento.',
        },
        {
          orgId: org.id, residentId: rosa, type: IncidentType.BEHAVIORAL, severity: IncidentSeverity.MINOR,
          status: IncidentStatus.RESOLVED, occurredAt: daysAgo(5, 11),
          location: 'Sala común', reportedById: nurseId, resolvedById: nurseId, resolvedAt: daysAgo(5, 13),
          description: 'Episodio de agitación durante actividad grupal.',
          resolution: 'Se retiró a espacio tranquilo; recuperó la calma en ~20 min. Psicología notificada para ajuste de plan.',
        },
      ],
    })
    console.log('  3 incidents (fall/skin/behavioral)')
  }

  // --- Assessments (Week 2) — GDS trajectory + WHOQOL + Barthel + TUG -------
  // Deterministic values so a wipe+reseed reproduces identical charts.
  const existingAssessments = await prisma.assessment.count()
  if (existingAssessments === 0) {
    const psychId = users.get(Role.PSYCHOLOGIST)!
    const geriatraId = users.get(Role.GERIATRICIAN)!
    const physioId = users.get(Role.PHYSIOTHERAPIST)!
    const weeksAgo = (n: number) => {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() - n * 7)
      d.setUTCHours(10, 0, 0, 0)
      // A seed run before 10:00 UTC would stamp week-0 rows in the future —
      // a timestamp the assessments API itself rejects. Clamp to just-now.
      return d.getTime() > Date.now() ? new Date(Date.now() - 5 * 60 * 1000) : d
    }
    const elena = createdResidents[0]!
    const rosa = createdResidents[1]!
    const miguel = createdResidents[2]!

    const rows: Array<{
      orgId: string; residentId: string; type: AssessmentType; score: number
      detail?: object; assessedAt: Date; assessedById: string
    }> = []

    // Weekly series spanning each resident's WHOLE care cycle (Elena week 12,
    // Rosa 8, Miguel 15 — must match the carecycle seed below) so the
    // 4-quadrant report has a true Week-1 baseline to compare against.
    // END VALUES are unchanged (GDS 4/5/9, Barthel 85/70/55, TUG 12/16/22) so
    // every latest-per-type consumer (wellness, report, copilot) is stable.
    const pushWeeklyTrack = (
      type: AssessmentType,
      assessedById: string,
      tracks: { id: string; weeks: number; start: number; end: number }[],
    ) => {
      for (const trk of tracks) {
        const span = trk.weeks - 1
        for (let w = span; w >= 0; w--) {
          const score = Math.round(trk.start + (trk.end - trk.start) * ((span - w) / span))
          rows.push({ orgId: org.id, residentId: trk.id, type, score, assessedAt: weeksAgo(w), assessedById })
        }
      }
    }

    // GDS (0..15, higher = worse), gently improving under care.
    pushWeeklyTrack(AssessmentType.GDS, psychId, [
      { id: elena, weeks: 12, start: 7, end: 4 },
      { id: rosa, weeks: 8, start: 8, end: 5 },
      { id: miguel, weeks: 15, start: 12, end: 9 },
    ])
    // Barthel (0..100 ADL independence, higher = better).
    pushWeeklyTrack(AssessmentType.BARTHEL, geriatraId, [
      { id: elena, weeks: 12, start: 75, end: 85 },
      { id: rosa, weeks: 8, start: 62, end: 70 },
      { id: miguel, weeks: 15, start: 45, end: 55 },
    ])
    // TUG (seconds, lower = better).
    pushWeeklyTrack(AssessmentType.TUG, physioId, [
      { id: elena, weeks: 12, start: 16, end: 12 },
      { id: rosa, weeks: 8, start: 19, end: 16 },
      { id: miguel, weeks: 15, start: 28, end: 22 },
    ])

    // WHOQOL (0..100 overall + four domains) — one recent point.
    const whoqol = [
      { id: elena, d: { physical: 68, psychological: 72, social: 65, environment: 74 } },
      { id: rosa, d: { physical: 60, psychological: 58, social: 52, environment: 70 } },
      { id: miguel, d: { physical: 45, psychological: 50, social: 48, environment: 62 } },
    ]
    for (const q of whoqol) {
      const overall = Math.round((q.d.physical + q.d.psychological + q.d.social + q.d.environment) / 4)
      rows.push({ orgId: org.id, residentId: q.id, type: AssessmentType.WHOQOL, score: overall, detail: q.d, assessedAt: weeksAgo(1), assessedById: psychId })
    }

    await prisma.assessment.createMany({ data: rows })
    console.log(`  ${rows.length} assessments (GDS/Barthel/TUG full-cycle trajectories + WHOQOL)`)
  }

  // --- Team notes (Week 2 / Fase 2) — cross-discipline observations --------
  const existingNotes = await prisma.note.count()
  if (existingNotes === 0) {
    const daysAgo = (n: number) => {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() - n)
      d.setUTCHours(10, 0, 0, 0)
      return d
    }
    const elena = createdResidents[0]!
    const rosa = createdResidents[1]!
    const miguel = createdResidents[2]!
    await prisma.note.createMany({
      data: [
        { orgId: org.id, residentId: miguel, area: NoteArea.NURSING, authorId: nurseId, body: 'Rechazó parte del desayuno; se ofreció colación a media mañana. Ánimo estable.', createdAt: daysAgo(1) },
        { orgId: org.id, residentId: miguel, area: NoteArea.CLINICAL, authorId: users.get(Role.GERIATRICIAN)!, body: 'Vigilar glucemia por dosis de metformina con baja ingesta. Revisión conjunta con Nutrición.', createdAt: daysAgo(1) },
        { orgId: org.id, residentId: elena, area: NoteArea.PSYCH, authorId: users.get(Role.PSYCHOLOGIST)!, body: 'Sesión individual: mejor participación social esta semana. Continuar enfoque actual.', createdAt: daysAgo(2) },
        { orgId: org.id, residentId: rosa, area: NoteArea.PHYSIO, authorId: users.get(Role.PHYSIOTHERAPIST)!, body: 'Marcha estable; sin incidentes de equilibrio. Progresar rutina de fuerza.', createdAt: daysAgo(3) },
      ],
    })
    console.log('  4 team notes')
  }

  // --- Care cycles (16-week "Modelo Plenitud") -----------------------------
  // startDate is anchored so the DERIVED current week lands where we want,
  // giving a spread across the cycle: Rosa sits exactly on the Week-8 midpoint,
  // Elena mid-reorientation, Miguel near closure. Deterministic (no random),
  // so wipe+reseed reproduces the same week each run.
  const existingCycles = await prisma.careCycle.count()
  if (existingCycles === 0) {
    const startOfToday = new Date()
    startOfToday.setUTCHours(0, 0, 0, 0)
    const startForWeek = (week: number) =>
      new Date(startOfToday.getTime() - (week - 1) * 7 * 24 * 60 * 60 * 1000)
    // Single source of truth: the SAME milestone catalog the API serves —
    // a week changed in service.ts can never drift from the seeded rows.
    const MILESTONES = DEFAULT_MILESTONES.map((type) => ({ type, week: MILESTONE_CATALOG[type].week }))
    const cycles = [
      { residentId: createdResidents[0]!, week: 12 }, // Elena — reorientation
      { residentId: createdResidents[1]!, week: 8 }, //  Rosa  — on the midpoint
      { residentId: createdResidents[2]!, week: 15 }, // Miguel — near closure
    ]
    const geriatraId = users.get(Role.GERIATRICIAN)!
    const DAY_MS = 24 * 60 * 60 * 1000
    for (const c of cycles) {
      const start = startForWeek(c.week)
      await prisma.careCycle.create({
        data: {
          orgId: org.id,
          residentId: c.residentId,
          cycleNumber: 1,
          startDate: start,
          lengthWeeks: 16,
          status: CareCycleStatus.ACTIVE,
          activeKey: c.residentId, // one ACTIVE cycle per resident (DB-enforced)
          createdById: geriatraId,
          milestones: {
            // Milestones the cycle has already passed were performed on
            // schedule → stamp completedAt (that week's date) so they read as
            // 'done'; the current/future ones stay open (current/upcoming).
            create: MILESTONES.map((m) => ({
              orgId: org.id,
              residentId: c.residentId,
              week: m.week,
              type: m.type,
              completedAt: m.week < c.week ? new Date(start.getTime() + (m.week - 1) * 7 * DAY_MS + 10 * 3_600_000) : null,
            })),
          },
        },
      })
    }
    console.log(`  ${cycles.length} care cycles (16-week Modelo Plenitud) + ${cycles.length * MILESTONES.length} milestones`)
  }

  // --- Module 6: Personalized Schedule / Agenda -----------------------------
  // A deterministic agenda (past + today + upcoming) anchored to the facility's
  // "today", so /sessions/today and the agenda panel always have live rows.
  const existingSessions = await prisma.session.count()
  if (existingSessions === 0) {
    const [elenaR, rosaR, miguelR] = createdResidents
    const physioU = users.get(Role.PHYSIOTHERAPIST)!
    const psychU = users.get(Role.PSYCHOLOGIST)!
    const medicoU = users.get(Role.FAMILY_DOCTOR)!
    const nutriU = users.get(Role.NUTRITIONIST)!
    const gerontoU = users.get(Role.GERONTOLOGIST)!
    // Anchor to the FACILITY's business date (same as the menu seed + the
    // /sessions/today query), NOT the UTC calendar date — otherwise, when the
    // seed runs in the early UTC morning, "UTC today" is the org's LOCAL tomorrow
    // and today's agenda comes back empty. hourUtc 15-18 (= 09-12 local, UTC-6/5)
    // keeps each session on the intended local date under any DST.
    const localToday = dateOnlyInTz(new Date(), 'America/Mexico_City')
    const at = (dayOffset: number, hourUtc: number) =>
      new Date(localToday.getTime() + dayOffset * 86_400_000 + hourUtc * 3_600_000)
    const S = (
      residentId: string, type: SessionType, title: string, ownerRole: Role, createdById: string,
      dayOffset: number, hourUtc: number, status: SessionStatus = SessionStatus.SCHEDULED, durationMin = 45,
    ) => ({ orgId: org.id, residentId, type, title, scheduledAt: at(dayOffset, hourUtc), durationMin, status, ownerRole, createdById })
    const sessionRows = [
      // TODAY — a live cross-resident agenda.
      S(elenaR!, SessionType.PSYCH, 'Sesión individual — estado de ánimo', Role.PSYCHOLOGIST, psychU, 0, 16),
      S(elenaR!, SessionType.PHYSIO, 'Rutina de movilidad + equilibrio (TUG)', Role.PHYSIOTHERAPIST, physioU, 0, 18),
      S(rosaR!, SessionType.ACTIVITY, 'Grupo de lectura', Role.GERONTOLOGIST, gerontoU, 0, 17, SessionStatus.SCHEDULED, 60),
      S(miguelR!, SessionType.MEDICAL, 'Revisión médica semanal', Role.FAMILY_DOCTOR, medicoU, 0, 15),
      // Recent past — completed (history/context).
      S(elenaR!, SessionType.PHYSIO, 'Rutina de movilidad', Role.PHYSIOTHERAPIST, physioU, -2, 18, SessionStatus.COMPLETED),
      S(rosaR!, SessionType.NUTRITION, 'Consulta nutricional', Role.NUTRITIONIST, nutriU, -3, 16, SessionStatus.COMPLETED),
      // Upcoming plan.
      S(elenaR!, SessionType.MEDICAL, 'Revisión de medicación (Dr. Fuentes)', Role.FAMILY_DOCTOR, medicoU, 2, 15),
      S(elenaR!, SessionType.PHYSIO, 'Rutina de movilidad + equilibrio', Role.PHYSIOTHERAPIST, physioU, 3, 18),
      S(rosaR!, SessionType.PSYCH, 'Grupo de apoyo social', Role.PSYCHOLOGIST, psychU, 4, 16, SessionStatus.SCHEDULED, 60),
      S(miguelR!, SessionType.PHYSIO, 'Prevención de caídas', Role.PHYSIOTHERAPIST, physioU, 5, 18),
      S(elenaR!, SessionType.ACTIVITY, 'Grupo de lectura', Role.GERONTOLOGIST, gerontoU, 6, 17, SessionStatus.SCHEDULED, 60),
      S(miguelR!, SessionType.NUTRITION, 'Consulta nutricional', Role.NUTRITIONIST, nutriU, 8, 16),
    ]
    await prisma.session.createMany({ data: sessionRows })
    console.log(`  sessions: ${sessionRows.length} agenda entries (Module 6)`)
  }

  // --- Family Portal messaging: a sample Elena thread ------------------------
  const existingMessages = await prisma.familyMessage.count()
  if (existingMessages === 0) {
    const elenaId = createdResidents[0]!
    const familyU = users.get(Role.FAMILY)!
    const gerontoU = users.get(Role.GERONTOLOGIST)!
    const daysAgoAt = (n: number, h: number) => {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() - n)
      d.setUTCHours(h, 0, 0, 0)
      return d
    }
    await prisma.familyMessage.createMany({
      data: [
        { orgId: org.id, residentId: elenaId, authorUserId: familyU, fromStaff: false, category: MessageCategory.QUESTION, body: '¿Cómo ha dormido mi mamá esta semana? La noté un poco cansada en la última videollamada.', createdAt: daysAgoAt(3, 15) },
        { orgId: org.id, residentId: elenaId, authorUserId: gerontoU, fromStaff: true, category: MessageCategory.QUESTION, body: 'Hola, gracias por escribir. Elena ha descansado bien; ajustamos su rutina de la tarde y participa con gusto en el grupo de lectura. Cualquier cosa, aquí estamos.', createdAt: daysAgoAt(3, 20) },
        { orgId: org.id, residentId: elenaId, authorUserId: familyU, fromStaff: false, category: MessageCategory.GRATITUDE, body: '¡Muchas gracias por el cuidado y el cariño de todo el equipo!', createdAt: daysAgoAt(2, 10) },
        { orgId: org.id, residentId: elenaId, authorUserId: familyU, fromStaff: false, category: MessageCategory.REQUEST, body: '¿Podríamos agendar una visita el domingo por la mañana?', createdAt: daysAgoAt(1, 9) },
      ],
    })
    console.log('  family messages: 4 (Elena thread)')
  }

  // --- Family Portal visit scheduler: sample Elena visits --------------------
  const existingVisits = await prisma.visitRequest.count()
  if (existingVisits === 0) {
    const elenaId = createdResidents[0]!
    const familyU = users.get(Role.FAMILY)!
    const gerontoU = users.get(Role.GERONTOLOGIST)!
    const inDaysAt = (n: number, h: number) => {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() + n)
      d.setUTCHours(h, 0, 0, 0)
      return d
    }
    await prisma.visitRequest.createMany({
      data: [
        { orgId: org.id, residentId: elenaId, requestedById: familyU, requestedAt: inDaysAt(2, 17), status: VisitStatus.CONFIRMED, familyNote: 'Visita familiar del domingo por la mañana.', teamNote: '¡Confirmado! Los esperamos, será muy valioso para Elena.', decidedById: gerontoU },
        { orgId: org.id, residentId: elenaId, requestedById: familyU, requestedAt: inDaysAt(9, 18), status: VisitStatus.PENDING, familyNote: '¿Podríamos visitarla también el siguiente fin de semana?' },
      ],
    })
    console.log('  visit requests: 2 (Elena)')
  }

  // --- Family Portal moments gallery (SYNTHETIC: no real photos) -------------
  const existingMedia = await prisma.mediaAsset.count()
  if (existingMedia === 0) {
    const elenaId = createdResidents[0]!
    const gerontoU = users.get(Role.GERONTOLOGIST)!
    const nurseU = users.get(Role.NURSE)!
    const ago = (n: number, h: number) => {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() - n)
      d.setUTCHours(h, 0, 0, 0)
      return d
    }
    await prisma.mediaAsset.createMany({
      data: [
        { orgId: org.id, residentId: elenaId, category: MediaCategory.MUSIC, caption: 'Elena cantó en la sesión de música de la mañana — se le veía radiante.', takenAt: ago(1, 16), uploadedById: gerontoU },
        { orgId: org.id, residentId: elenaId, category: MediaCategory.GARDEN, caption: 'Una mañana en el club de jardinería; plantó albahaca con mucho cariño.', takenAt: ago(3, 15), uploadedById: nurseU },
        { orgId: org.id, residentId: elenaId, category: MediaCategory.MEAL, caption: 'Disfrutó un almuerzo nuevo de proteína vegetal y le encantó.', takenAt: ago(4, 14), uploadedById: nurseU },
        { orgId: org.id, residentId: elenaId, category: MediaCategory.ACTIVITY, caption: 'Grupo de lectura del martes — compartió un poema que escribió de joven.', takenAt: ago(6, 17), uploadedById: gerontoU },
        { orgId: org.id, residentId: elenaId, category: MediaCategory.THERAPY, caption: 'Avances en su rutina de movilidad; cada vez más firme al caminar.', takenAt: ago(8, 18), uploadedById: nurseU },
        { orgId: org.id, residentId: elenaId, category: MediaCategory.CELEBRATION, caption: 'Celebración del cumpleaños de una compañera — Elena hizo la porra.', takenAt: ago(11, 16), uploadedById: gerontoU },
      ],
    })
    console.log('  moments gallery: 6 (Elena)')
  }

  // --- Smart kitchen (Module 7): dish catalog + restrictions + today's menu -
  // The cross-validator's demo state: Miguel's dinner (flan, high sugar) hits
  // his glucose-controlled diet -> RED conflict; Elena's lunch (pureed beef)
  // trips her no-red-meat preference -> AMBER review; everything else green.
  // Deliberately NOT wired into the alert engine (menu flags live in the menu
  // UI), so the 2-alert demo baseline is untouched.
  const existingDishes = await prisma.dish.count()
  if (existingDishes === 0) {
    // ing(code, es, en, qty, unit) — per single serving; drives the MRP list.
    const ing = (code: string, nameEs: string, nameEn: string, qty: number, unit: string) => ({ code, nameEs, nameEn, qty, unit })
    const dishes: Array<{ code: string; nameEs: string; nameEn: string; texture: DishTexture; allergens: string[]; attributes?: object; ingredients: object[] }> = [
      // Contains 200 ml milk → DAIRY must be declared or the validator would
      // green-light it for a lactose-intolerant resident.
      { code: 'AVENA_FRUTA', nameEs: 'Avena con fruta', nameEn: 'Oatmeal with fruit', texture: DishTexture.SOFT, allergens: ['GLUTEN', 'DAIRY'], ingredients: [ing('AVENA', 'Avena', 'Oats', 60, 'g'), ing('PLATANO', 'Plátano', 'Banana', 80, 'g'), ing('LECHE', 'Leche', 'Milk', 200, 'ml')] },
      { code: 'HUEVOS_REVUELTOS', nameEs: 'Huevos revueltos', nameEn: 'Scrambled eggs', texture: DishTexture.SOFT, allergens: ['EGG'], ingredients: [ing('HUEVO', 'Huevo', 'Egg', 2, 'pza'), ing('ACEITE', 'Aceite', 'Oil', 5, 'ml')] },
      { code: 'YOGUR_NUEZ', nameEs: 'Yogur con nuez y miel', nameEn: 'Yogurt with nuts & honey', texture: DishTexture.SOFT, allergens: ['DAIRY', 'NUTS'], attributes: { highSugar: true }, ingredients: [ing('YOGUR', 'Yogur', 'Yogurt', 150, 'g'), ing('NUEZ', 'Nuez', 'Walnuts', 20, 'g'), ing('MIEL', 'Miel', 'Honey', 15, 'g')] },
      { code: 'POLLO_VERDURAS', nameEs: 'Pollo con verduras al vapor', nameEn: 'Chicken with steamed vegetables', texture: DishTexture.NORMAL, allergens: [], ingredients: [ing('POLLO', 'Pollo', 'Chicken', 150, 'g'), ing('ZANAHORIA', 'Zanahoria', 'Carrot', 80, 'g'), ing('CALABAZA', 'Calabaza', 'Squash', 80, 'g')] },
      { code: 'CREMA_CALABAZA', nameEs: 'Crema de calabaza', nameEn: 'Squash cream soup', texture: DishTexture.PUREED, allergens: ['DAIRY'], ingredients: [ing('CALABAZA', 'Calabaza', 'Squash', 200, 'g'), ing('LECHE', 'Leche', 'Milk', 100, 'ml')] },
      { code: 'PESCADO_VAPOR', nameEs: 'Pescado al vapor con puré', nameEn: 'Steamed fish with mash', texture: DishTexture.SOFT, allergens: ['FISH', 'DAIRY'], ingredients: [ing('PESCADO', 'Pescado', 'Fish', 150, 'g'), ing('PAPA', 'Papa', 'Potato', 120, 'g'), ing('LECHE', 'Leche', 'Milk', 50, 'ml')] },
      { code: 'RES_GUISADA', nameEs: 'Res guisada con papa', nameEn: 'Beef stew with potato', texture: DishTexture.NORMAL, allergens: [], attributes: { redMeat: true }, ingredients: [ing('RES', 'Res', 'Beef', 150, 'g'), ing('PAPA', 'Papa', 'Potato', 120, 'g')] },
      { code: 'PURE_RES', nameEs: 'Puré de res con verdura', nameEn: 'Pureed beef with vegetables', texture: DishTexture.PUREED, allergens: [], attributes: { redMeat: true }, ingredients: [ing('RES', 'Res', 'Beef', 120, 'g'), ing('ZANAHORIA', 'Zanahoria', 'Carrot', 80, 'g')] },
      { code: 'SOPA_LENTEJAS', nameEs: 'Sopa de lentejas', nameEn: 'Lentil soup', texture: DishTexture.SOFT, allergens: [], ingredients: [ing('LENTEJA', 'Lenteja', 'Lentils', 90, 'g'), ing('ZANAHORIA', 'Zanahoria', 'Carrot', 60, 'g')] },
      { code: 'FLAN_CASERO', nameEs: 'Flan casero', nameEn: 'Homemade flan', texture: DishTexture.SOFT, allergens: ['DAIRY', 'EGG'], attributes: { highSugar: true }, ingredients: [ing('LECHE', 'Leche', 'Milk', 120, 'ml'), ing('HUEVO', 'Huevo', 'Egg', 1, 'pza'), ing('AZUCAR', 'Azúcar', 'Sugar', 30, 'g')] },
      { code: 'GELATINA_LIGHT', nameEs: 'Gelatina sin azúcar', nameEn: 'Sugar-free gelatin', texture: DishTexture.SOFT, allergens: [], ingredients: [ing('GELATINA', 'Gelatina light', 'Sugar-free gelatin', 120, 'g')] },
    ]
    await prisma.dish.createMany({ data: dishes.map((d) => ({ orgId: org.id, ...d, attributes: d.attributes ?? {} })) })
    console.log(`  ${dishes.length} dishes (institutional catalog + recipes)`)
  }

  const existingRestrictions = await prisma.dietaryRestriction.count()
  if (existingRestrictions === 0) {
    const nutriId = users.get(Role.NUTRITIONIST)!
    await prisma.dietaryRestriction.createMany({
      data: [
        // Elena — dysphagia grade 1 (soft texture) + avoids red meat.
        { orgId: org.id, residentId: createdResidents[0]!, type: RestrictionType.TEXTURE, code: 'SOFT_TEXTURE', note: 'Disfagia grado 1', createdById: nutriId },
        { orgId: org.id, residentId: createdResidents[0]!, type: RestrictionType.PREFERENCE, code: 'NO_RED_MEAT', note: 'Prefiere evitar carne roja', createdById: nutriId },
        // Rosa — nut allergy (zero tolerance) + lactose intolerance.
        { orgId: org.id, residentId: createdResidents[1]!, type: RestrictionType.ALLERGY, code: 'NUTS', note: 'Reacción alérgica documentada', createdById: nutriId },
        { orgId: org.id, residentId: createdResidents[1]!, type: RestrictionType.INTOLERANCE, code: 'DAIRY', note: 'Intolerancia a la lactosa', createdById: nutriId },
        // Miguel — glucose-controlled diet (diabetes + metformin).
        { orgId: org.id, residentId: createdResidents[2]!, type: RestrictionType.MEDICAL, code: 'SUGAR_CONTROLLED', note: 'DM2 en tratamiento con metformina', createdById: nutriId },
      ],
    })
    console.log('  5 dietary restrictions')
  }

  const existingMenu = await prisma.menuEntry.count()
  if (existingMenu === 0) {
    const nutriId = users.get(Role.NUTRITIONIST)!
    // The facility's business date (org timezone) — must match what the menu
    // endpoints resolve as "today", or an evening seed run would put the demo
    // matrix on a day the panels never query.
    const day = dateOnlyInTz(new Date(), 'America/Mexico_City')
    const dishByCode = new Map((await prisma.dish.findMany({ where: { orgId: org.id }, select: { id: true, code: true } })).map((d) => [d.code, d.id]))
    const slot = (residentIdx: number, when: Date, mealType: MealType, code: string) => ({
      orgId: org.id,
      residentId: createdResidents[residentIdx]!,
      dishId: dishByCode.get(code)!,
      date: when,
      mealType,
      createdById: nutriId,
    })
    // TODAY — the exact matrix the Nutrition/Chef panels validate live.
    const rows = [
      slot(0, day, MealType.BREAKFAST, 'AVENA_FRUTA'),
      slot(0, day, MealType.LUNCH, 'PURE_RES'), //        AMBER — no-red-meat preference
      slot(0, day, MealType.DINNER, 'PESCADO_VAPOR'),
      slot(1, day, MealType.BREAKFAST, 'HUEVOS_REVUELTOS'),
      slot(1, day, MealType.LUNCH, 'POLLO_VERDURAS'),
      slot(1, day, MealType.DINNER, 'SOPA_LENTEJAS'),
      slot(2, day, MealType.BREAKFAST, 'AVENA_FRUTA'),
      slot(2, day, MealType.LUNCH, 'RES_GUISADA'),
      slot(2, day, MealType.DINNER, 'FLAN_CASERO'), //    RED — high sugar vs glucose control
    ]
    // Next 6 days — a deterministic rotation so the weekly MRP list has volume.
    const B = ['AVENA_FRUTA', 'HUEVOS_REVUELTOS', 'YOGUR_NUEZ']
    const L = ['POLLO_VERDURAS', 'RES_GUISADA', 'SOPA_LENTEJAS', 'PESCADO_VAPOR']
    const D = ['CREMA_CALABAZA', 'SOPA_LENTEJAS', 'PESCADO_VAPOR', 'GELATINA_LIGHT']
    for (let d = 1; d <= 6; d++) {
      const when = new Date(day.getTime() + d * 24 * 60 * 60 * 1000)
      for (let r = 0; r < 3; r++) {
        rows.push(slot(r, when, MealType.BREAKFAST, B[(d + r) % B.length]!))
        rows.push(slot(r, when, MealType.LUNCH, L[(d + r) % L.length]!))
        rows.push(slot(r, when, MealType.DINNER, D[(d + r) % D.length]!))
      }
    }
    await prisma.menuEntry.createMany({ data: rows })
    console.log(`  ${rows.length} menu entries (today 7 green/1 amber/1 red + 6-day rotation for the MRP list)`)
  }

  // --- Kitchen inventory: stock per ingredient code ------------------------
  // Same codes the recipes use, so stock joins the MRP weekly need. Demo
  // state: most adequate, LECHE low (reorder), NUEZ critical (substitute).
  const existingInventory = await prisma.inventoryItem.count()
  if (existingInventory === 0) {
    const chefUserId = users.get(Role.CHEF)!
    const inv = (code: string, nameEs: string, nameEn: string, unit: string, stockQty: number, minQty: number) =>
      ({ orgId: org.id, code, nameEs, nameEn, unit, stockQty, minQty, updatedById: chefUserId })
    await prisma.inventoryItem.createMany({
      data: [
        inv('AVENA', 'Avena', 'Oats', 'g', 2000, 600),
        inv('PLATANO', 'Plátano', 'Banana', 'g', 1500, 700),
        inv('LECHE', 'Leche', 'Milk', 'ml', 1800, 3000), // LOW — below min, above half
        inv('HUEVO', 'Huevo', 'Egg', 'pza', 30, 18),
        inv('ACEITE', 'Aceite', 'Oil', 'ml', 900, 100),
        inv('YOGUR', 'Yogur', 'Yogurt', 'g', 1600, 900),
        inv('NUEZ', 'Nuez', 'Walnuts', 'g', 60, 150), // CRITICAL — at/below half the min
        inv('MIEL', 'Miel', 'Honey', 'g', 400, 120),
        inv('POLLO', 'Pollo', 'Chicken', 'g', 2200, 900),
        inv('ZANAHORIA', 'Zanahoria', 'Carrot', 'g', 2500, 1200),
        inv('CALABAZA', 'Calabaza', 'Squash', 'g', 2400, 1400),
        inv('PESCADO', 'Pescado', 'Fish', 'g', 2600, 1900),
        inv('PAPA', 'Papa', 'Potato', 'g', 3200, 2200),
        inv('RES', 'Res', 'Beef', 'g', 1400, 1000),
        inv('LENTEJA', 'Lenteja', 'Lentils', 'g', 1500, 1000),
        inv('AZUCAR', 'Azúcar', 'Sugar', 'g', 500, 50),
        inv('GELATINA', 'Gelatina light', 'Sugar-free gelatin', 'g', 900, 700),
      ],
    })
    console.log('  17 inventory items (LECHE low, NUEZ critical)')
  }

  // --- Family access: Jane sees ONLY Elena ---------------------------------
  const familyUserId = users.get(Role.FAMILY)!
  await prisma.residentAccess.upsert({
    where: { userId_residentId: { userId: familyUserId, residentId: firstResident } },
    update: {},
    create: { userId: familyUserId, residentId: firstResident, relation: 'daughter' },
  })

  // --- Self-service portal: the RESIDENT user IS Elena (relation 'self') ----
  const residentUserId = users.get(Role.RESIDENT)!
  await prisma.residentAccess.upsert({
    where: { userId_residentId: { userId: residentUserId, residentId: firstResident } },
    update: {},
    create: { userId: residentUserId, residentId: firstResident, relation: 'self' },
  })

  // --- Finance ledger: 6 months of revenue/expense + budgets + occupancy ----
  // Deterministic demo figures (MXN pesos → BigInt centavos) matching the
  // Financial Control dashboard's intended numbers. NOT tied to the 3 synthetic
  // residents — these are facility-level monthly aggregates.
  const existingFinance = await prisma.financeEntry.count()
  if (existingFinance === 0) {
    const pesos = (n: number) => BigInt(Math.round(n * 100)) // → centavos
    const startOfMonth = (monthsBack: number) => {
      const d = new Date()
      return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - monthsBack, 1))
    }
    // month 0 = current, gently improving margin over 6 months (oldest → newest).
    // revenue, [clinical, nutrition, therapy, admin, facilities], [fees,subs,act,other]
    const plan = [
      { rev: [168400, 22600, 6200, 4800], exp: [64750, 27750, 22200, 33300, 14000] }, // -5
      { rev: [170000, 22600, 6200, 5200], exp: [65500, 28200, 22600, 33000, 15200] }, // -4
      { rev: [172400, 23000, 6400, 5200], exp: [66300, 28800, 23100, 32700, 16500] }, // -3
      { rev: [174800, 23000, 6600, 5600], exp: [67100, 29400, 23600, 32500, 17900] }, // -2
      { rev: [176400, 23400, 6600, 5600], exp: [67900, 29900, 23900, 32400, 18700] }, // -1
      { rev: [168400, 22600, 6200, 4800], exp: [68680, 30300, 24240, 32320, 19460] }, //  0 (current, = mock)
    ]
    const REV_CATS = [FinanceCategory.RESIDENT_FEES, FinanceCategory.SUBSIDIES, FinanceCategory.ACTIVITIES, FinanceCategory.OTHER_REVENUE]
    const EXP_CATS = [FinanceCategory.CLINICAL, FinanceCategory.NUTRITION, FinanceCategory.THERAPY, FinanceCategory.ADMIN, FinanceCategory.FACILITIES]
    // Monthly department budgets (current-month, held flat across the window).
    const BUDGETS = [67000, 29000, 24000, 33000, 19000]
    const financierId = users.get(Role.FINANCE)!
    const entryRows: Array<{ orgId: string; periodMonth: Date; kind: typeof FinanceKind[keyof typeof FinanceKind]; category: typeof FinanceCategory[keyof typeof FinanceCategory]; amountCentavos: bigint; createdById: string }> = []
    const budgetRows: Array<{ orgId: string; periodMonth: Date; department: typeof FinanceCategory[keyof typeof FinanceCategory]; amountCentavos: bigint; createdById: string }> = []
    const periodRows: Array<{ orgId: string; periodMonth: Date; bedsTotal: number; bedsOccupied: number; closedAt: Date | null }> = []
    plan.forEach((p, i) => {
      const month = startOfMonth(5 - i)
      REV_CATS.forEach((cat, j) => entryRows.push({ orgId: org.id, periodMonth: month, kind: FinanceKind.REVENUE, category: cat, amountCentavos: pesos(p.rev[j]!), createdById: financierId }))
      EXP_CATS.forEach((cat, j) => entryRows.push({ orgId: org.id, periodMonth: month, kind: FinanceKind.EXPENSE, category: cat, amountCentavos: pesos(p.exp[j]!), createdById: financierId }))
      EXP_CATS.forEach((cat, j) => budgetRows.push({ orgId: org.id, periodMonth: month, department: cat, amountCentavos: pesos(BUDGETS[j]!), createdById: financierId }))
      // The two OLDEST months are already reconciled/closed (locked ledger).
      periodRows.push({ orgId: org.id, periodMonth: month, bedsTotal: 40, bedsOccupied: 37, closedAt: i <= 1 ? new Date() : null })
    })
    await prisma.financeEntry.createMany({ data: entryRows })
    await prisma.budget.createMany({ data: budgetRows })
    await prisma.financePeriod.createMany({ data: periodRows })
    console.log(`  finance: ${entryRows.length} ledger entries + ${budgetRows.length} budgets + ${periodRows.length} months occupancy`)
  }

  // --- Fixed inputs (versioned master data) --------------------------------
  await prisma.fixedInput.upsert({
    where: { key_version: { key: 'scale.barthel', version: 1 } },
    update: {},
    create: {
      key: 'scale.barthel',
      version: 1,
      payload: {
        name: { es: 'Índice de Barthel', en: 'Barthel Index' },
        range: [0, 100],
        interpretation: [
          { max: 20, es: 'Dependencia total', en: 'Total dependency' },
          { max: 60, es: 'Dependencia severa', en: 'Severe dependency' },
          { max: 90, es: 'Dependencia moderada', en: 'Moderate dependency' },
          { max: 99, es: 'Dependencia leve', en: 'Slight dependency' },
          { max: 100, es: 'Independiente', en: 'Independent' },
        ],
      },
    },
  })

  console.log(`\nSeeded: org=${org.name}, ${staff.length} users, ${createdResidents.length} residents`)
  console.log(`Dev login password for every seeded user: ${DEV_PASSWORD}`)
  console.log('All residents are isSynthetic=true.\n')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => void prisma.$disconnect())
