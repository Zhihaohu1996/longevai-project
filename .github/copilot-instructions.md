# LongevAI — Project Instructions

## No Emojis — Mandatory Rule

**NEVER use emoji characters anywhere in this codebase.**

This includes components, pages, data files, labels, badges, alerts, buttons, and any UI element.

Instead, use:
- **Lucide React icons** (already installed — `lucide-react`)
- **SVG icons** (inline or as components)
- **Other icon libraries** if needed (e.g., Heroicons, Phosphor)
- **CSS-based graphics** or any other form of digital art

Any existing emojis in the code should be replaced with proper icon components when touched.

## Design System — Liquid Glass v3 (Mandatory)

The whole UI follows the **Liquid Glass** design system documented in
[`DESIGN.md`](../DESIGN.md). Read it before writing any UI code. Non-negotiables:

- Surfaces use the `.glass-*` utilities from `src/index.css` (`glass-card`,
  `glass-panel`, `glass-modal`, `glass-dark`, `glass-input`, `glass-btn`,
  `glass-chip`) — **never opaque `bg-white` cards or `border-gray-200` borders**.
- Full-page containers are `bg-transparent` (an ambient mesh lives on `body::before`).
- Generous rounding everywhere: cards `3xl`+, inner panels `2xl`,
  buttons/inputs `xl`, pills `rounded-full`. No sharp corners.
- Max 2 nested `backdrop-blur` layers; deeper nesting uses plain translucency.
- Separators are hairlines (`.hairline` / `.hairline-w`), not gray borders.
- Canonical reference: `src/components/DashboardShell.jsx`.
