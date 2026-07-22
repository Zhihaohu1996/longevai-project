# LongevAI (Amatista Life) — Canonical System Overview

> **What this document is.** It reconciles the *intent* of the product (captured in
> the desktop source materials: an EN/ES clickable product demo, a system-architecture
> spec, and a dashboard design guide) with the *current implementation* (this React +
> Vite single-page app). It is the single reference for "what are we trying to build,
> and what is actually built today."
>
> **The short version (re-baselined 2026-07-22):** the **frontend is complete as a
> click-through prototype (~13 dashboards + a CEO hub), and a REAL backend is now in
> active construction** — ~35 Fastify+Prisma endpoints on MariaDB with real auth/RBAC,
> a tested deterministic conflict engine, a live-data copilot, SSE realtime, a
> hash-chained audit log and an outbox mailer, all local on branch
> `feat/phase1-backend` (not yet deployed). Six dashboards consume the API; seven are
> still mock. See §7 for the precise per-capability state and
> [ROADMAP.md → Estado por Fase](ROADMAP.md) for the DoD-level status table.
>
> **Companion docs:** [README.md](README.md) (stack/run), [DESIGN.md](DESIGN.md)
> (Liquid-Glass visual identity), [ROADMAP.md](ROADMAP.md) (phases 0–6 to production).

---

## 1. Purpose & Vision

### What it is
**LongevAI** is the software platform; **Amatista Life** is the care company/brand that
operates it (flagship tenant in the demo: *Residencia Geriátrica San Ángel*, a 24-resident
geriatric residence in Mexico City). LongevAI is pitched as an **operating system for
geriatric residential care** — a single coordinated record and workflow that unifies the
many specialists who care for an elderly resident, with an **AI copilot** as the connective
tissue between them.

### The problem it solves
Elder care today is **fragmented across disciplines** — gerontology, geriatrics, family
medicine, psychology, nutrition, physiotherapy, and nursing each keep their own notes and
rhythms. Nobody holds the whole picture, so cross-discipline problems slip through. The
demo's signature example: **Elena Morales (78, Rm. 12)** is on Metformin 850 mg while eating
only 61 % of her meals — a hypoglycemia risk that only becomes visible when the nutrition and
medication data are cross-referenced. LongevAI's core thesis is **interdependence**: the
physical, emotional, nutritional, cognitive, and clinical dimensions of an older adult are
entangled, so care must be coordinated — and **AI is positioned as the cross-specialist
synthesizer that no single human can be.**

### Target customer
Primarily **geriatric-residence operators/administrators** (the buyer cares about both
clinical outcomes *and* occupancy / ROI). A three-way **segment switcher (Geriatric Residence
/ Specialized Clinic / Wellness Center)** signals ambition to generalize to clinics and
longevity centers, though only the residence segment is built out.

### Core value proposition
1. **One connected record** across ~6–7 specialties per resident.
2. **A structured 16-week care cycle** ("Modelo Plenitud") with defined milestones
   (Week 1 intake, Week 8 mid-cycle re-evaluation, Week 16 closure + ROI).
3. **An AI copilot** that stratifies risk, detects cross-discipline conflicts, generates
   coordinated intervention plans, and drafts both empathetic **family reports** and
   executive **institutional reports**.
4. **Wellbeing translated into human meaning** for families (a numberless 5-dimension model)
   and into **KPIs / ROI** for management.

---

## 2. Users & Roles

The system defines **~11–12 human roles plus the AI copilot**. Each maps to a dedicated
dashboard.

| Role | Core responsibility | Cadence |
|---|---|---|
| **Gerontologist** (lead clinician / "conductor") | Facility-wide oversight of all residents; runs the daily Morning Briefing; owns the wellness plan; reviews & approves family reports before send. | Daily (first/last screen of the day) |
| **Geriatrician** | Deep clinical synthesis; produces the flagship **16-week integral report** with the **4-quadrant** (Physical / Nutritional / Emotional / Clinical) evolution chart at Week 8 and Week 16. | Intake, W8, W16 |
| **Family Doctor** | Weekly clinical follow-up: vitals trends, medication changes, incident review, weekly review form → instructions to nursing. | Weekly |
| **Psychologist** (thanatology) | GDS + WHOQOL screening, emotional-risk traffic light, therapeutic evolution log, grief/loss support. | Every 3 weeks |
| **Physiotherapist** | Mobility (TUG / SPPB / Barthel), falls prevention, exercise routines applied by staff between visits. | Monthly |
| **Nutritionist** | Per-resident menus, zero-tolerance restriction cross-validation, meal adherence, MRP shopping-list generation. | Daily input / weekly review |
| **Chef** | Kitchen execution: today's service list, real-time inventory, allergen confirmation before service, purchase log. | Real-time / daily |
| **Nursing Supervisor** | Highest-frequency data-entry point ("connective tissue"): per-shift logs, meal validation, incident reporting, executes specialist orders, submits morning briefing. | 3 shifts/day |
| **CEO / Strategic Director** | Reads signals not charts: Global Wellbeing Index, financial health, module compliance, satisfaction, expansion pipeline, critical escalations. | Monthly + real-time alerts |
| **Finance & Administration** | Monthly P&L, cost-per-resident-per-day, budget vs. actual, 16-week cycle ROI. | Monthly closing |
| **Facilities Administration** *(spec only — no dashboard)* | Utilities, maintenance, vendor performance, "hidden costs" feeding finance / CEO. | Ongoing |
| **Medical Director** *(spec only — no dashboard)* | Co-signs Week-16 cycle closure. | Per cycle |
| **Family Member** | Consumes the empathic, non-clinical Family Portal; books visits, messages the team, reads the monthly narrative report. | Monthly + notifications |
| **Resident / Patient** *(repo adds this)* | Self-service "Mi espacio": today's schedule, med check-off, mood check-in, meal feedback. | Daily |
| **AI Copilot** | Cross-specialist synthesizer: risk analysis, resident summaries, coordinated 7-day plans, conflict detection, report drafting. | On demand |

### How roles hand off
- **Nursing → everyone:** per-shift logs are the raw feed for the doctor's vital charts, the
  nutritionist's adherence tracker, and the gerontologist's morning briefing.
- **Specialists → Geriatrician → Family:** each specialist submits on their cadence; the
  geriatrician aggregates into the 16-week report, which is translated into the family's
  monthly narrative.
- **Nutritionist → Chef → Nursing → back to Nutritionist:** menu → validated service → meal
  validation → adherence feedback loop.
- **Incidents escalate:** Nursing → Doctor / Gerontologist → (if unresolved > 72 h) CEO;
  anything critical goes to **family by phone first**, then is confirmed in the portal.

---

## 3. The Full System Flow (INTENDED)

A resident's journey end-to-end, as specified in the architecture + dashboard docs:

1. **Admission (Week 1).** Gerontologist + Geriatrician capture the full clinical / emotional
   / social / functional profile; apply Barthel + GDS (and MNA / Mini-Mental). Initial
   **risk traffic light** set.
2. **Profiling & Identity.** The "Integral Identity" (symbolic / spiritual / habits /
   preferences) is built and the **Amatista Typology** assigned (e.g. "Reflexiva-Social") —
   this powers personalization.
3. **AI activates all modules.** The engine consolidates the profile and activates the
   16-week calendar, personalized menu, and therapeutic plan by crossing **Variable Inputs**
   (dynamic resident data) with **Fixed Inputs** (institutional master DB of scales,
   typologies, protocols).
4. **Planning & activation (Weeks 1–2).** 16-week agenda generated; Nutritionist + Chef build
   menus via the **MRP engine** (restrictions + allergies + cultural preferences +
   inventory); Psychologist + Physiotherapist activate session calendars.
5. **Daily operations loop (Weeks 2–15).** Nursing logs vitals, meds, meals, and observations
   across 3 shifts.
6. **Morning Briefing (daily, 10 min).** The "nervous system / heartbeat." Each area reports;
   the AI parses anomalies and **auto-generates prioritized alerts** routed to the responsible
   owner.
7. **Alert lifecycle.** On a threshold crossing: log → notify responsible specialist → track
   response time → **escalate to gerontologist / CEO if no action within 72 h.** Severity =
   green (info) / yellow (watch) / red (critical).
8. **Cross-discipline synthesis.** AI produces an **integrated diagnosis** across 6
   specialists, detects conflicts (e.g. Nutrition × Medicine hypoglycemia risk), and drafts a
   **coordinated 7-day intervention plan.**
9. **Weekly clinical review.** Family Doctor reviews trends, adjusts medications, pushes
   instructions into Nursing's Specialist-Instructions feed (24 h unconfirmed → reminder).
10. **Monthly family report.** AI drafts an empathic, non-clinical PDF around the **5
    wellbeing dimensions**; the Gerontologist reviews / approves; delivered by email / in the
    Family Portal.
11. **Week-8 mid-cycle evaluation.** Interdisciplinary committee compares progress vs. the
    Week-1 baseline; the plan is re-oriented; scales re-applied; **4-quadrant report**
    generated.
12. **Week-16 closure.** Geriatrician + Medical Director produce the full integral evaluation
    and satisfaction survey.
13. **Executive report + ROI.** All 9 modules roll up into the CEO's Unified Dashboard;
    cost-per-resident and ROI computed; **decision to renew the cycle or escalate care.**

---

## 4. Screens / Dashboards Inventory

The design guide specifies **11 role dashboards**; the repo implements **13 dashboard routes**
(adding a Patient Portal and a clinician-facing Patient 360 record). The CEO dashboard
additionally contains **8 internal sub-pages**.

### Verified route map ([src/App.jsx](src/App.jsx))
Auth gate: `ProtectedRoute` checks `localStorage['longevai-auth'] === 'true'`; otherwise
redirects to `/login`.

| Route | Component |
|---|---|
| `/login` | Login (fake auth + dev quick-access buttons) |
| `/hub` | DashboardHub (role landing grid) |
| `/dashboard/ceo` | CEODashboard (hosts 8 sub-pages) |
| `/dashboard/gerontologist` | GerontologistDashboard |
| `/dashboard/geriatrician` | GeriatricianDashboard |
| `/dashboard/family-doctor` | FamilyDoctorDashboard |
| `/dashboard/psychologist` | PsychologistDashboard |
| `/dashboard/physiotherapist` | PhysiotherapistDashboard |
| `/dashboard/nutritionist` | NutritionistDashboard |
| `/dashboard/chef` | ChefDashboard |
| `/dashboard/nursing` | NursingDashboard |
| `/dashboard/finance` | FinanceDashboard |
| `/dashboard/family` | FamilyPortal |
| `/dashboard/patient-360` | Patient360Dashboard |
| `/dashboard/patient-portal` | PatientPortal |
| `/dashboard/:dashboardId` | DummyDashboard ("under development" catch-all) |
| `*` | redirect to `/login` |

### What each dashboard is for
| Dashboard | Purpose |
|---|---|
| **Gerontologist** — Master Resident Overview | Command center: traffic-light resident grid, cross-area alert feed, daily agenda, family-report queue, cohort Barthel / GDS trends, Morning Briefing entry form. |
| **Geriatrician** — 16-Week Integral Report | Cycle overview with 4-quadrant radar, clinical history, medications, risk profile, specialist-input aggregator, one-click cycle report. |
| **Family Doctor** — Clinical Evolution Panel | Vitals time series, medication change log, incident timeline, inter-specialist reports, weekly review form, clinical KPIs. |
| **Psychologist** — Emotional Monitoring | GDS trajectory, WHOQOL radar, emotional-risk traffic light, therapeutic log, thanatological tracker, session calendar. |
| **Physiotherapist** — Functional Progress | Mobility timeline (TUG / SPPB / Barthel), improvement targets, falls log, exercise-routine manager, adherence. |
| **Nutritionist** — Smart Nutrition Control | Menu matrix, restriction cross-validator, meal adherence, feedback log, nutritional evolution, MRP shopping list. |
| **Chef** — Kitchen Execution & Inventory | Allergen alerts (pre-service confirm), today's service Kanban, real-time inventory, feedback, purchase log. |
| **Nursing** — Shift Operations | Shift-briefing checklist, per-resident shift log, meal validation, incidents, staff roster, specialist orders. |
| **CEO** — Unified Executive Dashboard | Container shell hosting 8 sub-pages (below). |
| **Finance** — Financial Control & Efficiency | P&L, cost-per-resident, budget vs. actual, 16-week cycle ROI, month-end checklist. |
| **Family Portal** — "Your Loved One's Wellbeing Portal" | Warm, non-clinical: 5-dimension wellbeing visual, daily card, monthly narrative report, moments gallery, visit scheduler, messaging, 16-week journey. |
| **Patient Portal** — "Mi espacio" *(repo-only)* | Resident self-service: today's schedule, med check-off, mood check-in, meal feedback, activity sign-up, chat. |
| **Patient 360** — Unified clinical record *(repo-only)* | Clinician EHR view: "single source of truth," vitals ranges, drug-interaction flags, assessments, therapies, alerts, incident escalation, cross-discipline notes. |

### CEO sub-pages (state-based tabs inside CEODashboard, **not** URL routes)
Executive Dashboard (default), **Residents 360**, **Multi-Specialist** (embedded
team-coordination view — the conceptual heart of the demo — with no route of its own),
**Operations** (Kanban), **Alerts** (severity filter), **Programs** (static), **Clinical
Insights** (static analytics), **Reports** (catalog + charts). These correspond to the page
files `ExecutiveDashboard.jsx`, `Residents.jsx`, `MultiSpecialist.jsx`, `Operations.jsx`,
`Alerts.jsx`, `Programs.jsx`, `Insights.jsx`, `Reports.jsx`, which are imported by
CEODashboard rather than routed directly.

### Supporting screens
**Login** (fake auth + dev quick-access buttons), **Dashboard Hub** (landing grid of all
roles), **DummyDashboard** ("under development" placeholder catch-all), **CopilotPanel**
(slide-in scripted AI drawer).

---

## 5. Architecture (INTENDED — from the spec)

The architecture doc is a **functional / operational** spec, not a full tech-stack spec, so
several layers are *requirements without named technologies*. The repo README / ROADMAP fill
in the intended stack.

| Layer | Intended design |
|---|---|
| **Core intelligence** | An "AI engine / LongevAI Engine" whose intelligence comes from **crossing Variable Inputs × Fixed Inputs.** The ROADMAP names **Claude (Anthropic)** as the intended AI engine (Phase 3). The spec itself names no specific LLM. |
| **Fixed-Inputs master DB** | Centralized, **versioned, audited** store of clinical scales (Barthel / GDS / WHOQOL / TUG / SPPB / MNA / Mini-Mental), Amatista typologies, protocol templates, validation rules — "never edited in place." |
| **MRP nutrition engine** | Rules / cross-validation engine crossing restrictions + allergies + preferences + inventory → validated menus; **zero error tolerance**, allergen flagged *before* service. |
| **Alert engine** | Threshold-triggered: log → notify → track response → escalate at a **72 h SLA**; three severity levels. Morning-Briefing anomalies auto-trigger alerts. |
| **Realtime** | "Real-time" KPI aggregation, inventory, and app alerts are stated as *requirements*; no transport (websockets / pub-sub) named. |
| **Auth / RBAC** | Implied via "dashboard schema by user role" (per-role dashboards) + an anonymization policy. No identity provider or permission model specified. ROADMAP Phase 1 = real auth + RBAC. |
| **Reports / BI** | CEO BI layer via **Power BI or embedded analytics** with monthly PDF export; auto-generated empathic **family PDF** via a template engine, delivered by email. |
| **Compliance** | Spec covers anonymization, audit / versioning, allergen zero-tolerance, incident SLAs. ROADMAP explicitly targets **NOM-024 / NOM-004 / LFPDPPP** (Mexican health-data & privacy law) in a later security phase. |
| **Frontend (as built)** | **Vite + React 19**, `react-router-dom` **v7**, Tailwind CSS **v4** (Vite plugin), **Recharts** for charts, **lucide-react** icons, **framer-motion**, a lightweight bilingual (es / en) `t({es,en})` i18n context. Deployed as a static build at `longevai.cerounocero.online`. |
| **Integrations referenced** | Google Calendar / Forms / Sheets, Power BI, email, CRM (expansion pipeline), HR / payroll. |

**Masthead scope from the spec:** 9 modules, 16-week cycle, 11 user roles, 112 total inputs,
9 dashboards.

---

## 6. Data Model — Core Entities

- **Resident** (name, age, room, admission date, attending physician, comorbidities, wellbeing
  score, risk level, cycle week, **Amatista Typology**, autonomy level)
- **Integral Identity Profile** (symbolic / spiritual / habits / preferences, advance
  directives) + **Meaning Map**
- **5 Wellbeing Dimensions** (Physical Vitality, Emotional Joy, Nutrition & Flavor,
  Participation / Engagement, Safety & Peace — 0–100, shown numberless to families)
- **Clinical Scales / Assessments** (Barthel, GDS-15, WHOQOL-BREF, TUG, SPPB, MNA, Mini-Mental,
  Tinetti — value + interpretation)
- **Vital Signs** (BP, glucose, SpO2, temperature, HR, weight — time series)
- **Medication** (name, dose, frequency, indication, status, adherence %, **interaction flags**)
- **Specialist / Staff member** (discipline, availability, compliance %, last-assessment recency)
- **Specialist Assessment / Note** (per-discipline metrics + narrative + urgency)
- **Alert** (title, severity Critical / Watch / Info, source, owner, SLA, cross-discipline flag,
  status)
- **Cross-discipline Conflict** (involved disciplines, mechanism, coordinated action, AI protocol)
- **Incident** (type, severity, escalation pipeline reported → reviewed → escalated → resolved)
- **Shift Log / Shift Task** (vitals, meds administered, meal validation, observations, mood)
- **Morning Briefing / Minutes** (attendees, anomalies, generated alerts)
- **Care Program / Plan** (Modelo Plenitud phases, Fall Prevention, Emotional Wellbeing Program;
  contributors, phase, progress %)
- **Menu / Dietary Restriction / MRP** (per-resident menu, validation state, allergen / texture /
  portion, shopping list with a waste buffer)
- **Care Goal / Weekly Action items**
- **AI Insight / Correlation** (coefficient, significance, involved specialties)
- **Family Report** (5-dimension narrative) & **Institutional Report** (KPIs, per-specialty
  performance, financial / ROI)
- **KPI / Metric** (occupancy, Global Wellbeing Index, adherence, satisfaction, ROI)
- **Financial record** (revenue MXN, cost %, margin %, cost-per-resident, cycle ROI, budget
  variance)
- **Family ↔ Team Message** (category, 48 h SLA), **Visit request / Video call**, **Photo /
  Moment**
- **Copilot Conversation** (prompts, responses)
- **Segment / Facility** (Geriatric Residence / Clinic / Wellness Center)

---

## 7. Intent vs. Implementation — Gap Analysis

### 7.0 Current state (2026-07-22 re-baseline)

The table in §7.1 describes the **pre-backend prototype baseline (July 2026)** and remains
accurate for the surfaces still on mock. Since then, branch `feat/phase1-backend` (~20 local
commits, not pushed) changed the following rows materially:

| Capability | State now (evidence) |
|---|---|
| **Backend / API** | **Real**: Fastify 5 + Prisma on MariaDB (`server/`), ~35 endpoints — auth, residents, vitals, meals, alerts, incidents, assessments, overview, reports (+send/deliveries), wellness, copilot, SSE `/events`, audit (+integrity). Local only; no CI/deploy yet. |
| **Authentication** | **Real**: argon2id + 15m JWT / rotating refresh in httpOnly cookies; single-use password reset via emailed link; 13-role RBAC matrix + per-resident scoping; staff-only `report:read`/`copilot:ask` protect the family-safe boundary. Missing: user-provisioning endpoints (accounts exist only via seed). |
| **AI engine** | **Grounded-real / Claude-dormant**: deterministic conflict engine (5 tested rules) auto-fires on vitals/meals writes; copilot + AI report narrative answer from live DB context via a provider abstraction; the Anthropic provider activates with `ANTHROPIC_API_KEY` (spend-cap enforcement, consent check and PII minimization are open preconditions). |
| **Persistence** | Core entities live in MariaDB shared across roles; `localStorage` remains only on still-mock dashboards. |
| **Alert engine** | Real lifecycle: engine-raised, DB-dedup under concurrency (unique `openKey`), acknowledge/resolve/dismiss, 6 live dashboards, SSE push in ~1s. |
| **Reports** | Real data snapshot + printable page + AI narrative + send-to-all-linked-family with delivery history — to a disk **outbox** (SMTP transport pending), no PDF render yet. |
| **Realtime** | Real SSE (`alert:read`-gated) with client reconnect + polling fallback. |
| **Compliance** | Foundations: hash-chained audit log (full-column hash, single-writer, monotonic timestamps) + CEO/OWNER viewer with integrity check; backup/restore scripts + runbook; synthetic-data gates. Missing: consent capture UI, privacy notice, off-box backups, encryption at rest, NOM-024/CFDI. |
| **Shared data across roles** | True for migrated entities (nurse-entered datum → geriatrician/CEO panels); still false for the 7 mock dashboards. |

### 7.1 Pre-backend baseline (July 2026 — historical, still accurate for mock surfaces)

| Capability | Docs / demo promise | Repo at baseline | Gap |
|---|---|---|---|
| **Backend / API** | Event-driven data flows across 9 modules; many origin → destination data connections. | **0 % — no backend, no API, no `fetch`/`axios` anywhere.** All data is module-scope mock arrays; Recharts renders static data. | Entire server, DB, and data layer missing. |
| **Authentication** | Real auth + RBAC ("dashboard schema by user role"). | **Fake:** any non-empty email + password (or a dev button) writes `localStorage['longevai-auth']='true'`. No token, no user object, no role, no expiry. | Real identity, sessions, and role-based permissions all missing. |
| **AI engine** | Claude-powered cross-specialist synthesis, conflict detection, plan / report generation, anomaly → alert. | **Scripted:** `CopilotPanel` uses a fake typing delay + keyword matching (`riesgo/risk`, `resumen/summary`, `plan`) returning hard-coded bilingual responses about Elena Morales. No LLM call. | No real AI — all "AI" outputs are canned text. |
| **Persistence** | Versioned / audited master DB; durable resident records. | **`localStorage` only,** and only for user writes (profiles, briefings, notes, checklists, favorites, booked slots). Much is transient React state that resets on reload. | No durable, shared, multi-user data store. |
| **Alert engine / SLA / escalation** | Auto-generated alerts, 72 h SLA, escalation to gerontologist / CEO, response-time tracking. | Alerts are **static mock lists**; severity filters and expand / collapse work, but **"Resolve" and per-alert action chips are inert.** Patient360 "Acknowledge" only closes the modal. | Alert lifecycle is display-only. |
| **Morning Briefing → alerts** | Briefing anomalies auto-parse into routed alerts. | Gerontologist / Nursing briefing forms **save to `localStorage`** but do **not** parse anomalies or generate any alert. | Anomaly parsing + routing missing. |
| **MRP nutrition engine** | Rules engine crossing restrictions × inventory → menu; zero-tolerance allergen block before service. | Menu matrix + restriction "validator" show **pre-computed static** validated / conflict states. Nutritionist "Export CSV" / "Generate Order" are inert; Chef "Confirm Safe" only writes a `localStorage` timestamp. | No real cross-validation computation or procurement. |
| **Reports (family + institutional)** | AI-generated PDFs, Power BI export, email delivery, gerontologist review workflow. | **No PDF / report generation exists.** Reports "Generate / Download / Print / Export / Filter" are inert. FamilyPortal "Download PDF" = `window.print()`. Report "send" flips status in state only. | Report generation, export, email, and BI integration all missing. |
| **Realtime** | Real-time KPIs, inventory, app alerts. | Only cosmetic `setInterval` clocks (Chef service countdown, Nursing shift clock) drive display. | No realtime transport. |
| **Notifications** | Multi-tier alerts; family "phone first"; 48 h message SLA; 24 h order reminders. | Notification bells show **hard-coded counts**. Messaging (Family / Patient portals) is **optimistic-local only — no backend, no reply ever arrives.** | No real notification / messaging system. |
| **Compliance (NOM-024 / LFPDPPP)** | Anonymization, audit / versioning; ROADMAP targets Mexican health-data law. | None — no encryption, PII handling, audit log, or anonymization. Health data lives in plaintext `localStorage` / mock. | Entire compliance layer missing. |
| **Multi-segment (Clinic / Wellness)** | One platform, three settings via a segment switcher. | Switcher exists (geri / clinic / wellness) but **only geriatric content is built.** | Clinic / Wellness are label-only. |
| **Shared data across roles** | Single record / single source of truth. | Each dashboard **re-declares its own copy** of the cohort (the flagship resident appears under drifting names / rooms across dashboards). | No shared data model; values can and do diverge. |
| **Operations task board** | Create / manage shift tasks. | Kanban **move arrows work**, but the **"Create Task" modal submit is fake** — inputs never read, no task created. | Task creation missing. |
| **Frontend UI** | 11+ role dashboards, all screens. | **~100 % complete** as a click-through prototype (13 dashboards + CEO hub + portals). | This layer is genuinely done. |

**Bottom line:** the app is a **fully navigable, bilingual, visually complete prototype with
zero production backend.** The genuinely wired-and-persistent surface is narrow:
navigation / filters / selectors / modals, per-role profile editing, and a handful of
`localStorage` writes (Finance checklist / notes, Gerontologist briefing, clinical notes / acks
in the specialist dashboards, Chef / Nursing shift state).

---

## 8. Key Discrepancies & Surprises

**In the repo but NOT emphasized in the docs**
- **Patient Portal ("Mi espacio")** — a resident-facing, accessibility-first self-service app
  (med check-off, mood check-in). The design guide specs 11 dashboards ending at the *Family*
  Portal; a distinct *resident* portal is a repo addition.
- **Patient 360 clinical dashboard** — a clinician-facing "single source of truth" EHR-style
  record exists as its own route, overlapping the gerontologist / geriatrician views.
- **Dev "Quick Access" login buttons** that bypass even the fake credential check — a prototype
  convenience with obvious security implications if shipped as-is.
- **`window.print()` masquerading as "Download PDF"** in the Family Portal.

**In the docs but NOT (meaningfully) in the repo**
- **The 9 functional modules** as an organizing backbone — referenced everywhere in the spec
  but not reflected as any code structure; dashboards are organized by role, not module.
- **Facilities Administration** and **Medical Director** roles from the spec have no dedicated
  dashboard.
- **The 16-week cycle as a live engine** — it appears only as static progress bars / labels;
  no cycle state machine, no Week-8 / Week-16 triggers.
- **Cross-discipline conflict detection** (the product's headline differentiator, e.g.
  Metformin × 61 % adherence) exists only as **pre-written mock text**, not computed from data.
- **Power BI / Google Workspace / email / CRM / HR integrations** — named in the spec, absent
  in code.
- **The "Fixed Inputs" versioned master database** — the conceptual heart of the AI's
  "rulebook" — has no implementation.

**Consistency & localization surprises**
- **Numbers drift between screens** because data is duplicated: ExecutiveDashboard shows 24
  residents / 7 alerts while `Residents.jsx` defines a different count; Sidebar / Header badges
  and Programs stats are **hard-coded strings not derived from the arrays.**
- **The demo is Spanish-first.** The "EN" demo is an incomplete translation leaking Spanish
  ("Adherence nutricional", half-translated AI responses); both builds hard-code `es-MX`
  locale, MXN currency, and "San Ángel." The repo defaults to Spanish.
- **Two brand names coexist:** *LongevAI* (platform / vendor) vs. *Amatista Life* (care facility
  / methodology, owner of "Modelo Plenitud" and the "Amatista Typology").
- **Two shell systems coexist in the repo:** CEODashboard uses a custom `Sidebar + Header` with
  state-tab navigation; every other role uses a shared `DashboardShell` with `activeSection` —
  they do not share chrome, and heavy copy-paste duplication (SectionCard / Modal /
  ProfileEditModal / NoteSection) recurs across ~8 files.

---

## 9. So — what are we trying to accomplish?

In one sentence: **turn a beautiful, fully-clickable but entirely mock prototype into a real,
connected, Claude-powered care-coordination product** in which a datum entered once (by a nurse,
a specialist, the kitchen) flows to every role that needs it, the AI reasons over real resident
data to catch cross-discipline risks, and the outputs (family reports, executive KPIs, alerts)
are generated and delivered for real — under Mexican health-data compliance.

The build sequence for that is already written in [ROADMAP.md](ROADMAP.md): **Phase 0** engineering
foundations → **Phase 1** real auth + RBAC → **Phase 2** domain CRUD + shared data (the moment the
app stops being a façade) → **Phase 3** the Claude AI engine (the actual product promise) →
**Phase 4** reports / notifications / real family portal → **Phase 5** security & NOM-024 /
LFPDPPP compliance → **Phase 6** hardening, testing, and scale.

Treat **sections 1–6** of this document as the target product definition, **§7.0** as the
authoritative record of the current build's true state (re-baselined 2026-07-22), and
**§7.1–8** as the historical pre-backend baseline (still accurate for the surfaces that
remain mock). What genuinely remains: user provisioning, the unbuilt domain entities
(medication CRUD, care cycles, menus/MRP, sessions, messaging, finance), Claude-live +
its guardrails, SMTP/PDF delivery, consent capture and the rest of the compliance layer,
deployment/CI, and integration/E2E test coverage.
