# LongevAI — Amatista Life · Care Intelligence Platform

High-fidelity frontend prototype for a geriatric-residence care platform.
Eleven role-specific dashboards (gerontologist, geriatrician, family doctor,
psychologist, physiotherapist, nutritionist, chef, nursing, CEO, finance and a
family portal) monitor residents through a 16-week care cycle, with mock data
and a simulated AI copilot. Fully bilingual (ES/EN).

## Stack

- **React 19** + **Vite** (SPA, `react-router-dom` v7)
- **Tailwind CSS v4** — design tokens in [`src/index.css`](src/index.css)
- **Recharts** (charts) · **lucide-react** (icons) · **framer-motion**

## Design system — Liquid Glass v3

The entire UI follows an iOS-inspired glassmorphism system: translucent
blurred surfaces, generous continuous rounding, ambient color mesh.

- **Read [`DESIGN.md`](DESIGN.md)** before styling anything — tokens, the
  `.glass-*` utility API, component conventions and the v2→v3 migration map.
- Canonical reference implementation: [`src/components/DashboardShell.jsx`](src/components/DashboardShell.jsx).
- Hard rule: **no emojis** — lucide icons only (see
  [`.github/copilot-instructions.md`](.github/copilot-instructions.md)).

## Develop

```bash
npm install
npm run dev       # dev server with HMR
npm run lint      # eslint
npm run build     # production bundle -> dist/
npm run preview   # serve the production build locally
```

## Project layout

```
src/
├── index.css               # Liquid Glass tokens + utilities (source of truth)
├── App.jsx                 # routes (login -> hub -> /dashboard/<role>)
├── i18n/LanguageContext.jsx# ES/EN context, t({es,en}) helper
├── components/
│   ├── DashboardShell.jsx  # shared chrome for the 10 specialist dashboards
│   ├── Sidebar/Header      # CEO dashboard chrome
│   └── CopilotPanel.jsx    # simulated AI chat
└── pages/                  # one dashboard per role + CEO sub-pages
```

## Auth & data

Demo-grade by design: login accepts any credentials and sets
`localStorage['longevai-auth']`; all clinical data is mocked inside each page;
the copilot answers from scripted responses. There is no backend.

## Deployment

Static build served by nginx at **https://longevai.cerounocero.online**
(web root `/srv/longevai` on the VPS). Redeploy = `npm run build` + upload
`dist/` contents.
