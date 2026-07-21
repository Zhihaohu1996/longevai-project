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
    vitals: env.VITE_API_VITALS !== 'false',
    alerts: env.VITE_API_ALERTS !== 'false',
  },
}
