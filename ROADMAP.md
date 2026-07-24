# LongevAi — Plan de acción a producción

> Estado (re-baseline **2026-07-22**): **frontend ~100% como prototipo** y **backend REAL en
> construcción** — ~35 endpoints Fastify+Prisma sobre MariaDB con auth/RBAC reales, motor de
> conflictos determinista, copilot con datos vivos, SSE, auditoría hash-chained y outbox de
> correo (todo local, rama `feat/phase1-backend`, sin push). Ver la tabla
> **[Estado por Fase](#estado-por-fase--dod-2026-07-22)** para el DoD real de cada fase.
> Este documento sigue siendo el plan para llegar a *producto operable*.
> Complementa a [DESIGN.md](DESIGN.md) (identidad visual) y [README.md](README.md).

---

## 1. Estado actual (línea base — actualizada 2026-07-22)

| Capa | Estado | Nota |
|---|---|---|
| Frontend (UI) | ✅ ~100% prototipo · ✅ 12/12 paneles con capa de datos reales | **TODOS** los dashboards consumen la API (TanStack Query, flags en `src/lib/config.js`): Enfermería, Geriatra, Gerontólogo, CEO/Ejecutivo, Portal Familiar, Reporte del Residente, Psicología, Fisioterapeuta, Médico Familiar, Paciente 360°, Nutrición/Chef (Cocina Inteligente), **Finanzas** (dashboard de Finanzas y Administración — NO es el Módulo 9, que es Facilities/Operaciones: P&L/margen/ocupación/varianza presupuestal del libro contable) y **Portal del Paciente** (autoservicio: bienestar propio + ciclo de 16 semanas, self-scoped). Patrón "live layer": panel real montado ARRIBA del mock, flag-gated; UX sin backend (checklists, ánimo, mensajería) permanece local |
| Diseño / identidad | ✅ | LongevAi liquid glass (DESIGN.md), desplegado |
| Backend / API | 🔶 real, en construcción | Fastify 5 + Prisma sobre **MariaDB** (`server/`): ~35 endpoints (auth, residentes, vitales, comidas, alertas, incidentes, evaluaciones, overview, reportes, wellness, copilot, SSE, auditoría) — local, sin desplegar |
| Persistencia | 🔶 MariaDB para lo migrado | entidades núcleo en DB compartida entre roles; notas/checklists/acks de paneles mock siguen en `localStorage` |
| Auth / permisos | ✅ real (usuarios sembrados) | argon2id + JWT/refresh en cookies httpOnly, recuperación de contraseña (enlace de un solo uso), matriz RBAC 13 roles + scoping por residente, permisos staff-only `report:read`/`copilot:ask`; **falta alta de org/staff/familiares** (cuentas solo por seed) |
| IA (Copilot) | 🔶 grounded real / Claude latente con guardarraíles listos | motor de conflictos determinista (5 reglas, testeado) + copilot y narrativa de reporte con datos vivos; proveedor Claude implementado con TODOS sus guardarraíles (tope de gasto, de-identificación PII de salida, consentimiento, versión de prompt) — inactivo solo hasta poner `ANTHROPIC_API_KEY` |
| Seguridad / cumplimiento | 🔶 cimientos | AuditLog hash-chained (hash de columnas completas, escritor único) + visor con verificación de integridad; scripts backup/restore con runbook; gates `isSynthetic`+`ALLOW_REAL_PHI`; **faltan** captura de consentimiento, aviso de privacidad, cifrado en reposo, NOM-024/CFDI |
| Pruebas / CI/CD / observabilidad | 🔶 81 tests unitarios | reglas/RBAC/money/copilot (módulos puros); sin tests de integración de rutas, sin E2E, sin CI (bloqueado en push/VPS), observabilidad = pino |

**Problema central (original, parcialmente resuelto):** el flujo clave ya ESTÁ conectado para lo migrado — una alerta que dispara Enfermería aparece en el panel del Geriatra y del CEO en ~1s (SSE). Sigue pendiente conectar los paneles de especialistas y todas las entidades restantes del §3.

---

## 2. Arquitectura objetivo

Reutiliza la infraestructura ya montada en el VPS (nginx + systemd + apps Node detrás de `/api/`, como `develop-longevai`).

```
Navegador
   │  HTTPS (longevai.cerounocero.online)
   ▼
nginx (VPS)
   ├─ /            → SPA estática (React build, ya desplegada en /srv/longevai)
   └─ /api/*       → reverse proxy a 127.0.0.1:<puerto>  (servicio systemd)
                          │
                          ▼
                    API (Node: Fastify/NestJS)
                    ├─ Auth + RBAC (JWT/refresh o sesiones)
                    ├─ Dominio (residentes, evaluaciones, alertas, comidas, finanzas)
                    ├─ Servicio de IA  ──────► Anthropic Claude API
                    ├─ Reportes (PDF) + Email (envío a familia)
                    └─ Realtime (WebSocket/SSE) para alertas entre roles
                          │
                          ▼
                    PostgreSQL (Prisma)  +  almacenamiento de archivos (fotos, PDFs)
```

**Stack (DECIDIDO e implementado — actualizado 2026-07-22):**
- **Frontend:** el actual (React 19 + Vite) + TanStack Query y cliente HTTP propio (`src/lib/apiClient.js`); migración mock→API entidad por entidad detrás de flags (`src/lib/config.js`).
- **Backend:** Node + **Fastify 5** en monorepo `server/` (plantillas systemd/nginx en `deploy/`).
- **DB:** **MariaDB 11.4** + **Prisma** (provider `mysql`, migraciones versionadas; dev en Docker puerto 3307). *(El plan original decía PostgreSQL; se eligió MariaDB por alineación con la infraestructura de la empresa.)*
- **Auth:** JWT de acceso (15m) + refresh rotatorio, cookies httpOnly; hashing **argon2id**; recuperación de contraseña con enlace de un solo uso.
- **IA:** **Anthropic Claude API** vía abstracción de proveedor (`server/src/modules/copilot/`): explicador determinista activo hoy; Claude se enciende con `ANTHROPIC_API_KEY` (checklist de guardarraíles COMPLETO: tope de gasto `AiSpend`, de-identificación PII de salida, consentimiento `INTL_TRANSFER_AI`, versión de prompt).
- **Correo:** abstracción de mailer con **outbox a disco** hoy (`server/var/outbox`, inspeccionable); transporte SMTP = swap de configuración pendiente de credenciales.
- **Realtime:** **SSE** (`GET /events`, gated por `alert:read`) con reconexión y polling de respaldo.
- **Archivos:** almacenamiento en disco del VPS (o S3-compatible) para fotos de galería y PDFs *(pendiente)*.

---

## 3. Modelo de datos (entidades núcleo)

```
Organization (residencia)  1─┐
  └─ User (staff)  ── role (RBAC)                 Familia → FamilyUser
  └─ Resident  1──┐
        ├─ CareCycle (16 semanas: inicio, semana actual, estado)
        ├─ Assessment (Barthel, GDS, WHOQOL, TUG, BMI, ...)  [autor, fecha, valores]
        ├─ Medication + MedicationLog
        ├─ VitalSign (serie temporal)
        ├─ Note / SpecialistInput  (por rol, por sección)
        ├─ Alert (severidad, área, estado, asignado)   ← fluye a todos los roles
        ├─ Incident (caídas, etc. + pipeline de escalación)
        ├─ Meal / MenuItem / Restriction / Allergen / MealAdherence
        ├─ Session (psico/fisio/etc.) + Agenda/Appointment
        ├─ Report (familiar / integral)  + envío
        └─ MediaAsset (galería) 
  └─ Finance: Budget, PnLLine, CostPerResident, ROISnapshot
  └─ AuditLog (quién vio/editó qué y cuándo)  ← requisito de cumplimiento
```

---

## 4. Fases

Cada fase termina con un **Definition of Done (DoD)** verificable y desplegable.

### Estado por Fase — DoD (2026-07-22)

> Tabla viva: un commit solo puede reclamar «Fase X DoD» contrastando contra esta tabla.
> ✅ cumplido · 🔶 parcial · ❌ pendiente. La **evidencia** es el endpoint/pantalla/test que lo prueba.

| Fase | DoD literal | Estado | Evidencia y qué falta |
|---|---|---|---|
| **0 Cimientos** | `GET /api/health` responde 200 detrás de HTTPS; deploy automatizado | 🔶 | Health real y monorepo `server/` ✅ (local); plantillas systemd/nginx escritas; **pipeline CI escrito** (`.github/workflows/ci.yml`: lint/build + typecheck + unit + integración + E2E con stack completo — latente hasta el primer push) ✅. **Falta:** push/PR, VPS, HTTPS — bloqueado en la entrega de infraestructura (PENDING-INPUTS §1–4, §7) |
| **1 Auth+RBAC** | Cada rol entra a su panel; un rol no puede acceder fuera de su alcance | ✅ | Login/refresh/logout/me/reset reales ✅; matriz RBAC 13 roles + scoping por residente, 81 tests ✅; frontera family-safe reforzada (`report:read`/`copilot:ask`) ✅; **provisión de usuarios** (OWNER crea personal + invita familiares con enlace de contraseña, `POST /users`, `POST /residents/:id/family`, panel `/admin/users`) ✅. Pendiente menor: alta de *organización* nueva (multi-tenant) sigue por seed |
| **2 Dominio+CRUD** | Un dato entra una vez y lo ven los roles correctos; nada vive solo en el navegador | 🔶 ~40% de entidades | Resident/VitalSign/Alert/Incident/Assessment/MealAdherence/**Medication**/**Note** (notas de equipo cross-disciplina) reales y cross-role ✅ (alerta de Enfermería → Geriatra/CEO vía SSE; prescribir metformina auto-dispara el motor de conflictos; los paneles de Psicólogo (GDS/WHOQOL), Fisioterapeuta (Barthel/TUG), Médico Familiar (signos vitales 30d/medicación/alertas+incidentes) y Paciente 360° (expediente unificado real con consentimientos) muestran datos REALES + campanas con alertas vivas; **CareCycle** — el motor del ciclo de 16 semanas "Modelo Plenitud" (semana/fase/hitos/lectura de reportes S8+S16 DERIVADOS del inicio del ciclo, fiel al doc de Arquitectura de liderazgo) real en Geriatra + Paciente 360° ✅; **4 cuadrantes** — el "signature output" (Físico/Nutricional/Emocional/Clínico vs. línea base S1, DERIVADO de Barthel/GDS/ingesta/vitales reales, metas de las tablas KPI de liderazgo) con radar + evolución semanal en Geriatra ✅; **Cocina Inteligente (Módulo 7, P0)** — catálogo de platillos + restricciones dietéticas + matriz de menú con el validador cruzado de tolerancia cero (alergia/médica/textura → rojo, preferencia → ámbar) real en Nutrición (matriz) y Chef (lista de servicio + banner de alérgenos) + **lista de compras MRP** (raciones/platillo × receta × 15% de merma, derivada del menú planeado de la semana) en Nutrición y Chef + **inventario en tiempo real** (existencias vs. mínimo vs. necesidad semanal MRP, semáforo, el Chef registra el conteo diario inline — Módulo 7 COMPLETO) ✅; **Finanzas (dashboard de Finanzas/Administración)** — P&L mensual, margen operativo, ocupación, costo/residente/día y varianza presupuestal (RED sólo si SOBRE presupuesto >5%, per el doc de liderazgo; WATCH >3% es enriquecimiento propio; gasto sin presupuesto = ALERT, no 0% verde) DERIVADOS del libro contable en BigInt centavos (`finance:read` = Finanzas/CEO/Owner, sin acceso clínico) + **escritura financiera** (presupuestos por depto, ocupación, y **cierre de mes** que BLOQUEA el libro — sin más registros/ediciones; `finance:write` = Finanzas/Owner) ✅; **Portal del Paciente** — el residente ve su PROPIO bienestar (estado gentil no-clínico, lecturas recientes, ingesta) + su ciclo de 16 semanas, self-scoped por ResidentAccess — nunca otro residente ✅; **Agenda (Módulo 6)** — la agenda personalizada del residente (sesiones fisio/psico/médica/nutrición/actividad/visita), con la agenda institucional del día (org-wide) real en el panel del Gerontólogo (coordinador dueño de la agenda per liderazgo); "hoy" = fecha de negocio de la instalación (zona horaria del org), no UTC; `session:write` = coordinador + especialistas que dirigen sesiones ✅; **Mensajería familia↔equipo** — el hilo real por residente en el Portal Familiar (categorías pregunta/inquietud/agradecimiento/solicitud, SLA 48h vía `pendingReplySince`), resident-scoped — la familia sólo toca el hilo de SU ser querido; `message:write` = familia (propio) + coordinador + enfermería; NO es expediente clínico ✅; **Agenda de visitas** — la familia solicita visitas y el equipo confirma/rechaza (resident-scoped; SÓLO el equipo decide, la familia nunca auto-confirma; un choque con la agenda de terapia se marca) ✅; **Galería de momentos** — el muro de momentos curados por el equipo (categoría + descripción + fecha) real en el Portal Familiar, resident-scoped, SINTÉTICO por diseño (sin bytes de foto, sin PHI); `media:write` = coordinador (Gerontólogo) + enfermería (curado por el equipo), la familia SÓLO lee ✅). **Falta:** subida real de fotos/bytes a la galería (Fase 4 — hoy sintético por diseño); checklists/ánimo/acks en `localStorage` (UX sin backend, por diseño); **12/12 dashboards con datos reales** ✅ |
| **3 IA (Claude)** | El Copilot responde con datos reales y genera un borrador de reporte útil | 🔶 «grounded» ✅ · guardarraíles Claude-live ✅ | Copilot determinista con contexto vivo (residentes/alertas/vitales/meds/escalas) + narrativa IA en el reporte + 11 tests ✅. **Precondiciones del gate «Claude-live» — TODAS listas ✅:** tope de gasto mensual real (`AI_MONTHLY_SPEND_CAP_USD` → libro `AiSpend`, estima USD por tokens en BigInt micros, degrada a determinista al alcanzar el tope; `$0` = bloquear todo, falla-cerrado ante error de BD); consentimiento `INTL_TRANSFER_AI` verificado antes de cualquier transferencia (copilot y reporte); **de-identificación PII en la frontera de salida** (nombres→códigos "Residente N" en todo el texto, habitación descartada, edad 90+ agrupada y fechas sin hora — cuasi-identificadores HIPAA Safe Harbor; los códigos se re-mapean a nombres reales para el personal autorizado); versionado de prompts (`COPILOT_PROMPT_VERSION` en auditoría). 24-agente review adversarial → frontera PII verificada limpia (sin fuga de nombre/habitación). **Falta:** SOLO `ANTHROPIC_API_KEY` (poner el env + smoke-test enciende Claude) |
| **4 Salidas** | Un reporte llega al correo del familiar; una alerta crítica notifica en tiempo real | 🔶 realtime ✅ | SSE + bell + refetch ✅; envío a TODOS los familiares vinculados con historial ✅ — pero a **outbox en disco**, no a un inbox real (SMTP = swap pendiente); **render a PDF real** (pdfkit server-side con resumen IA consent-gated, bilingüe, `GET /residents/:id/report.pdf`) ✅; **demo:reset de un comando** (wipe→seed→motor de conflictos→outbox limpio) ✅. **Falta:** SMTP real (adjuntará este PDF), push/SMS, envío calendarizado, portal familiar interactivo (mensajería familia↔equipo con SLA 48h + agenda de visitas con confirmación del equipo + galería de momentos YA reales; la galería es sintética (categoría+descripción+fecha, sin bytes de foto — la subida de imágenes reales sigue pendiente en esta fase)) |
| **5 Cumplimiento** | Bitácora activa, respaldos verificados, aviso de privacidad y consentimiento implementados | 🔶 | Bitácora hash-chained (hash de columnas completas, escritor único, timestamps monótonos) + visor con verificación de integridad ✅; scripts backup/restore + runbook ✅; **captura de consentimiento** (privacy/data/INTL_TRANSFER_AI: endpoints + revocación ARCO + panel `/admin/users`; la IA no envía datos a Claude sin consentimiento) ✅. **Falta:** aviso de privacidad como documento, simulacro de restore off-box, cron en VPS, grant INSERT-only aplicado en DB, retención/borrado, cifrado en reposo, NOM-024/CFDI |
| **6 Endurecimiento** | Cobertura E2E de flujos 0→n; presupuesto de rendimiento | 🔶 | 87 tests unitarios ✅; **integración de rutas** (`app.inject()`, RBAC/scoping por rol×endpoint — 17 tests que blindan la frontera PHI que se filtró) ✅ `npm run test:integration`; **E2E Playwright comprometido** (23 tests sobre la app real: login/routing por rol, paneles con datos vivos, copilot, reporte+prescripción, admin/consent) ✅ `npm run test:e2e`; **code-splitting por ruta** (React.lazy: ~1.4 MB → ~40 chunks) ✅. **Falta:** Sentry/métricas/uptime, multi-tenant operativo (el arranque+seed del stack ya está automatizado en el job E2E de ci.yml) |

### Fase 0 — Cimientos de ingeniería (1 semana)
- Repo con backend (`/api`) + frontend en monorepo o repos separados; `.env` por entorno.
- Postgres provisionado en el VPS (usuario dedicado, no root); Prisma + primera migración.
- Servicio systemd para la API + bloque nginx `/api/` (mismo patrón que `develop-longevai`).
- Pipeline CI (lint + build + test) y despliegue reproducible.
- **DoD:** `GET /api/health` responde 200 detrás de HTTPS; deploy automatizado.

### Fase 1 — Auth + RBAC + usuarios (1–2 semanas)
- Registro/login reales; hashing; JWT/refresh o sesión.
- Modelo de **roles y permisos** (ver §9); middleware de autorización por endpoint.
- Alta de organización, staff y familiares; recuperación de contraseña.
- Frontend: reemplazar el login falso y `ProtectedRoute` (hoy flag localStorage) por auth real + guard por rol.
- **DoD:** cada rol entra a su panel; un rol no puede acceder a datos fuera de su alcance.

### Fase 2 — Dominio + CRUD + datos compartidos (3–5 semanas)
- Endpoints CRUD de todas las entidades (§3); validación (zod) y paginación.
- Migrar los ~62 arreglos mock y los `localStorage` (notas, checklists, acks) a la API.
- Frontend: TanStack Query, estados de carga/vacío/error, optimistic updates.
- **El flujo se conecta:** una alerta creada por Enfermería aparece en el panel del Geriatra y del CEO.
- **DoD:** un dato entra una vez y lo ven los roles correctos; nada vive solo en el navegador.

### Fase 3 — El motor de IA (Claude) (2–3 semanas) — *el corazón del producto*
- Servicio de IA en el backend que consume la **Anthropic Claude API** con contexto real del residente/cohorte.
- Copilot funcional (reemplaza las respuestas guionizadas de [CopilotPanel.jsx](src/components/CopilotPanel.jsx)): Q&A sobre datos reales, resúmenes, priorización de riesgo.
- Correlaciones/insights (p. ej. "baja adherencia dietética ↔ deterioro GDS") y borradores de recomendaciones.
- Generación asistida de reportes (integral y familiar) a partir de los aportes de especialistas.
- Guardarraíles: PII mínima al modelo, prompts versionados, citación de la fuente de datos, revisión humana antes de acciones clínicas.
- **DoD:** el Copilot responde con datos reales del residente y genera un borrador de reporte útil.

### Fase 4 — Salidas: reportes, notificaciones, portal familiar (2–3 semanas)
- **Reportes reales:** render a PDF + plantillas; los botones "Generar/Descargar/Enviar" (hoy inertes) funcionan.
- **Envío por email** al familiar; **notificaciones** (push/email/SMS) para alertas críticas.
- **Portal Familiar real:** cuentas de familiares, mensajería bidireccional persistida, subida de fotos a la galería, agenda de visitas con confirmación.
- Realtime (WS/SSE) para que las alertas lleguen sin recargar.
- **DoD:** un reporte mensual se genera y llega al correo del familiar; una alerta crítica notifica en tiempo real.

### Fase 5 — Seguridad, cumplimiento e integraciones (2–4 semanas)
- **Cumplimiento (MX):** expediente clínico electrónico **NOM-024-SSA3 / NOM-004-SSA3**; **LFPDPPP** (aviso de privacidad, consentimiento, derechos ARCO). HIPAA si hubiera operación en EE.UU.
- Cifrado en tránsito (ya HTTPS) y en reposo; `AuditLog` de accesos/ediciones; respaldos automáticos + prueba de restauración; retención y borrado.
- Integraciones: facturación/CFDI (ya hay `cfdi`/`facturacioncapital` en el VPS) para Finanzas; opcional EHR/lab/dispositivos de signos vitales; calendario.
- **DoD:** bitácora de auditoría activa, respaldos verificados, aviso de privacidad y consentimiento implementados.

### Fase 6 — Endurecimiento y escala (continuo)
- Pruebas: unitarias (dominio), integración (API), E2E (Playwright) de los flujos críticos por rol.
- Observabilidad: logs estructurados, métricas, alertas de error (Sentry/uptime).
- Rendimiento: **code-splitting** (hoy el bundle JS es ~1.4 MB en un solo chunk), lazy-load por ruta/rol, caché.
- Multi-tenant (varias residencias/sedes) y panel de administración.
- **DoD:** cobertura E2E de los flujos 0→n; presupuesto de rendimiento cumplido.

---

## 5. RBAC — matriz de acceso (resumen)

| Rol | Lee | Escribe |
|---|---|---|
| Gerontólogo (coordinador) | todo lo clínico de sus residentes | agenda, reportes familiares, briefing |
| Geriatra | expediente completo, aportes de especialistas | evaluaciones, medicación, reporte integral |
| Médico Familiar | signos vitales, medicación, incidentes | registros clínicos, revisión semanal |
| Psicólogo / Fisio / Nutriólogo | su dominio + contexto del residente | sus evaluaciones/sesiones/notas |
| Chef | menús, restricciones, alérgenos, inventario | servicio, compras, inventario |
| Enfermería | operación del turno, órdenes | bitácora, incidentes, validación de comidas |
| CEO | agregados de toda la organización (solo lectura) | — |
| Finanzas | finanzas + KPIs agregados | presupuesto, notas financieras |
| Familia | **solo su ser querido**, vista de bienestar | mensajes, solicitudes de visita |

Principio: **mínimo privilegio**. El Chef no ve historias clínicas; la Familia solo ve a su residente.

---

## 6. Backlog inmediato de pulido de frontend (del audit)

Pequeño y de bajo riesgo; puede hacerse ya, en paralelo a la Fase 1. *(Los ítems de crash/gráfica ya se corrigieron.)*

- [x] **Psicólogo:** perfil crasheaba (faltaban `ProfileField`/`ProfileEditModal`) — **corregido**.
- [x] **Psicólogo/Geriatra:** radar WHOQOL/evolución con `dataKey="actual"` en vez de `current` (serie principal invisible) — **corregido**.
- [x] **Paciente 360°** (clínico, expediente unificado del residente) y **Portal del Paciente** (autoservicio) — **agregados** como módulos nuevos.
- [x] **Portal Familiar:** botón "Download PDF" cableado a `window.print()`; contexto de cuenta de familia + lista de familiares — **hecho**.
- [ ] **Botones "de acción" inertes** (Acknowledge, Add Note, Generate/Download PDF, Take Action, Quick Actions del CEO, toggle Ciclo/Mensual del Ejecutivo): hoy sin `onClick`. Se conectan de verdad en Fases 2–4; mientras tanto, darles feedback (modal/toast) o deshabilitarlos para que no parezcan rotos.
- [ ] **i18n a medias:** varias cadenas `t({es,en})` con valores idénticos (p. ej. `"Cancelar"` con inglés = "Cancelar") y datos mock mezclados ES/EN. Completar traducciones.
- [ ] **Galería del Portal Familiar:** la capa de datos ya es real (MediaAsset — categoría+descripción+fecha, sintética por diseño); los mosaicos usan emoji/ícono tintado por categoría como placeholder — falta el componente de imagen/thumbnail real cuando haya subida de fotos/bytes (Fase 4).
- [ ] **CEO:** no tiene sección de perfil (decisión de diseño); definir si se agrega.

---

## 7. Secuencia e hitos sugeridos

| Hito | Fases | Resultado |
|---|---|---|
| **M1 — "Conectado"** | 0–2 | Deja de ser fachada: auth real + datos compartidos entre roles |
| **M2 — "Inteligente"** | 3 | El Copilot y los insights funcionan con datos reales (la promesa del producto) |
| **M3 — "Hacia afuera"** | 4 | Reportes por email, notificaciones y portal familiar real |
| **M4 — "Operable"** | 5–6 | Cumplimiento clínico, respaldos, pruebas, rendimiento → listo para clientes reales |

**Orden crítico:** 0 → 1 → 2 son prerequisito de todo. La 3 (IA) puede empezar en cuanto haya datos reales (fin de Fase 2). Cumplimiento (5) debe estar **antes** de operar con residentes reales, no después.

---

## 8. Riesgos principales

- **Cumplimiento tardío:** operar con PHI real sin NOM/LFPDPPP es un riesgo legal — no dejar la Fase 5 para el final si ya hay datos reales.
- **Costo/latencia de IA:** definir modelo por caso de uso, caché de respuestas, límites de tokens y revisión humana en decisiones clínicas.
- **Migración de mock→API:** hacerla entidad por entidad detrás de feature flags para no romper la demo mientras se construye.
