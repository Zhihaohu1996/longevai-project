# LongevAi — Guía de identidad visual (implementación)

> Sistema de diseño de **LongevAi**, SaaS de salud/longevidad con IA.
> Look *liquid glass* (estilo Apple): superficies translúcidas con desenfoque,
> degradado insignia turquesa→azul→violeta→magenta, aura de marca detrás del vidrio.
>
> **Fuente de verdad:** tokens y utilidades en [`src/index.css`](src/index.css).
> **Referencia canónica:** [`src/components/DashboardShell.jsx`](src/components/DashboardShell.jsx).
> Toda la copy/UI en **español**, *sentence case*. Sin emojis (lucide only).

---

## 1. Personalidad

Clínica pero cálida, tecnológica, premium, confiable. La identidad hereda el
logo: corazón de vidrio turquesa→violeta con esfera púrpura.

## 2. Paleta (7 colores + variantes de texto)

| Nombre | Hex | Token utilidad | Rol |
|---|---|---|---|
| Turquesa Vital | `#2FD4C6` | `turquesa` | acento — **relleno / sobre oscuro** |
| Violeta LongevAi | `#8B3FD9` | `violeta` | primario, marca |
| Índigo Profundo | `#241452` | `ink` / `brand-dark` | texto principal, oscuros |
| Magenta Real | `#6E2CA5` | `magenta` | hover, extremo del degradado |
| Azul Sereno | `#5B8DE5` | `azul` | info |
| Platino | `#E8E6F0` | `platino` | neutro claro |
| Carbón Nocturno | `#150A26` | `carbon` / `brand-dark-deeper` | base oscura |

**Variantes de texto sobre claro (AA):** turquesa `#2FD4C6` → `turquesa-txt` `#0E8C7E`;
azul `#5B8DE5` → `azul-txt` `#3F72CC`; violeta `#8B3FD9` → `violeta-txt` `#7A2FC9`.
Regla: **turquesa como relleno; su tono profundo como texto.**

### Alias `brand-*` (remapeados)

Todo el código existente usa clases `brand-*`; en `@theme` están remapeadas a la
identidad, así que recolorean solas. No hace falta reemplazar cada clase:

| Clase | Ahora es |
|---|---|
| `brand-primary` | violeta `#8B3FD9` |
| `brand-primary-dark` | magenta `#6E2CA5` |
| `brand-accent` | turquesa profundo `#0E8C7E` (AA como texto **y** relleno) |
| `brand-accent-light` | turquesa vivo `#2FD4C6` (glows, puntos activos, iconos sobre oscuro) |
| `brand-dark` | índigo `#241452` (texto / superficies oscuras) |
| `brand-dark-deeper` | carbón `#150A26` |
| `brand-muted` | `#6B5B95` (labels) |
| `brand-light` | `#F6F5FB` |

## 3. Gradiente insignia

`linear-gradient(90deg,#2FD4C6 0%,#5B8DE5 38%,#8B3FD9 72%,#6E2CA5 100%)` — utilidades
`.bg-lv-gradient` (fondos hero/iconos) y `.text-gradient` (títulos con clip).
**Reservado a logo / hero / iconos de marca / título destacado.**
**Nunca** en botones, tiles de datos ni superficies extensas.

## 4. Tipografía

- **Sora** (`font-display`) → títulos, números de métricas, texto de botón. Pesos 500/600.
- **Inter** (`font-sans`, por defecto) → cuerpo, labels, texto largo.
- Base layer ya aplica Sora a `h1–h6` y a `button`. En **números de métrica grandes**
  (divs/spans) añade `font-display` explícito.
- *Sentence case*. Sin ALL CAPS ni Title Case (salvo el nombre propio **LongevAi**).

## 5. Liquid Glass

1. Superficies semitransparentes (blanco ~0.5) con `backdrop-filter: blur()`.
2. Borde claro 1px (`rgba(255,255,255,0.6)`) + brillo interno arriba.
3. Sombra suave índigo abajo (`rgba(36,20,82,…)`).
4. Esquinas: `rounded-pill` (999px) en botones/badges, `rounded-tile`/24px en tiles/cards.

**El vidrio necesita color detrás.** La malla ambiental (`body::before`, en aura
turquesa/azul/violeta/magenta) da ese color a todas las superficies glass sin coste.
Para paneles hero añade blobs `.lv-aura .lv-aura--turquesa|violeta|azul|magenta`
dentro de un contenedor `relative overflow-hidden`.

Compatibilidad: los utilities ya incluyen `-webkit-backdrop-filter` y hay un
`@supports` de *fallback* sólido.

## 6. Utilidades (API en `index.css`)

| Clase | Uso |
|---|---|
| `glass-card` | superficie primaria — cards, tablas, paneles de gráfica (radio 24) |
| `glass-panel` | subsección dentro de un card (sin blur, radio 20) |
| `glass-modal` | modales, dropdowns, popovers (más opaco) |
| `glass-dark` | chrome oscuro — sidebar, headers oscuros (vidrio índigo) |
| `glass-input` | campos de formulario (focus ring turquesa) |
| **`btn-primary`** | **CTA primaria — vidrio tinte violeta, pill, SIN degradado** |
| `glass-btn` | botón secundario/neutro — vidrio claro, pill |
| `glass-chip` | pills / filtros |
| `glass-badge--ok` / `--pro` | pills de estado (activo / pro) |
| `glass-hover` | lift en cards clicables |
| `text-gradient` / `bg-lv-gradient` | degradado insignia |
| `hairline` / `hairline-w` | separadores finos (claro / sobre oscuro) |
| `shadow-glass[-sm\|-lg\|-btn]` | sombras vidrio tinte índigo |
| `font-display`, `rounded-pill`, `rounded-tile` | tipografía / radios |

## 7. Logo

Marca = corazón de vidrio + esfera. Assets en `public/`: `logo-mark.png` (cuadrado),
`favicon.png`, `logo-full.png` (lockup). Componente
[`src/components/Logo.jsx`](src/components/Logo.jsx):
`<LogoMark size={36} />` (marca en tile blanco redondeado — se ve bien sobre claro y
sobre el sidebar índigo) y `<LogoLockup />` (lockup completo para hero).
En chrome: `<LogoMark />` + wordmark **“LongevAi”** en `font-display` (la “Ai” puede ir
en `text-brand-primary`/`text-gradient`).

## 8. Migración v3-glass → identidad LongevAi

La mayor parte del recolor es automática (alias `brand-*` + malla + fuentes base).
Lo que SÍ hay que tocar por archivo:

| Patrón | Acción |
|---|---|
| Botón con **degradado de relleno** (`bg-gradient-to-* from-… to-…` en `<button>`/CTA) | → `btn-primary` (primario) o `glass-btn` (secundario). Quitar el degradado. |
| Icono de logo (Leaf/Heart de lucide en un recuadro) en chrome | → `<LogoMark />` |
| Wordmark texto “LongevAI” | → “LongevAi” (mantener acento de color en “Ai”) |
| Hex antiguos hardcodeados (`#4A8C62`, `#C8923A`, `from-[#...]`, etc.) — decoración de marca | → hues de la identidad (violeta/turquesa/azul/magenta) o `bg-lv-gradient` |
| Colores de marca en Recharts (stroke/fill/`stopColor`) | → `#8B3FD9` violeta, `#2FD4C6` turquesa, `#5B8DE5` azul; grid `rgba(36,20,82,0.08)` |
| Número de métrica grande | añadir `font-display`; valor de acento en `turquesa-txt`/`azul-txt`/`violeta-txt` |
| Título hero destacado | opcional `text-gradient` |

### Reglas duras (no romper)
1. **Solo clases/estilos visuales + logo.** No tocar lógica, estado, handlers, datos,
   claves de objetos, i18n `t({es,en})`, rutas.
2. **Preservar los colores semánticos clínicos**: rojo=crítico, ámbar=advertencia,
   esmeralda=estable/ok, azul=info. NO recolorear estados clínicos a la marca; el
   rebrand aplica a *marca/primario/acento/botones/tipografía/glass*, no a la semántica.
3. Lint limpio (sin imports huérfanos). Sin emojis. Alturas de gráfica intactas.
4. Presupuesto de blur: máx. 2 capas `backdrop-filter` anidadas.

## 9. Do / Don't

**Sí:** botones glass pill; Sora en títulos/métricas/botones; turquesa relleno /
`#0E8C7E` texto; aura detrás del glass; índigo `#241452` para texto sobre claro.
**No:** degradado de relleno en botones; turquesa puro como texto sobre blanco;
sombras duras/negras; glass sobre blanco sin aura; ALL CAPS / Title Case.
