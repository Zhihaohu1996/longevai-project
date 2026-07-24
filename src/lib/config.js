// Feature flags — the switch that lets each entity flip from inline mock to the
// real API independently, WITHOUT a big-bang rewrite (roadmap Week 1/2).
//
// Rule (enforced by convention + review): a screen reads EITHER the API (flag
// on) OR shows real loading/empty/error states. It must NEVER silently fall
// back to a hardcoded mock constant when the flag is on and the DB is empty —
// that would hide a broken DB wiring. See the wipe-then-verify gate.
//
// Flags can be overridden per-environment via Vite env vars (VITE_*). Defaults
// below are what a normal dev/pilot run uses.

const env = import.meta.env

export const flags = {
  // Serves the frozen sales-demo mock instead of live data. Never on in prod.
  demoMode: env.VITE_DEMO_MODE === 'true',

  // Per-entity mock -> API cutover. Default ON: the migrated screens use the
  // real backend. Set VITE_API_<X>=false to force a screen back onto mock.
  api: {
    residents: env.VITE_API_RESIDENTS !== 'false',
    // `alerts` is the master gate for the Fase-2 live clinical layers (vitals /
    // meds / assessments / cycle / quadrant panels all ride on it) — there is
    // no separate vitals switch, so none is defined here.
    alerts: env.VITE_API_ALERTS !== 'false',
    incidents: env.VITE_API_INCIDENTS !== 'false',
    menu: env.VITE_API_MENU !== 'false',
    finance: env.VITE_API_FINANCE !== 'false',
    // Module 6 — the personalized schedule / agenda (sessions).
    sessions: env.VITE_API_SESSIONS !== 'false',
    // AI Copilot backend (roadmap Fase 3). On: the panel asks the real endpoint,
    // grounded in live data; the deterministic explainer answers until an
    // ANTHROPIC_API_KEY is set server-side, then it's live Claude.
    copilot: env.VITE_API_COPILOT !== 'false',
  },
}
