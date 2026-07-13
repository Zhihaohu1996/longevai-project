# LongevAi — Plan de acción a producción

> Estado: **frontend ~100% completo** (11 paneles + hub, todas las secciones renderizan UI real).
> **Backend: 0%.** Este documento es el plan para pasar de *demo de alta fidelidad* a *producto operable*.
> Complementa a [DESIGN.md](DESIGN.md) (identidad visual) y [README.md](README.md).

---

## 1. Estado actual (línea base)

| Capa | Estado | Nota |
|---|---|---|
| Frontend (UI) | ✅ ~100% | 13 paneles (11 por rol + **Paciente 360°** clínico + **Portal del Paciente** autoservicio) + hub CEO; datos mock; auditado sección por sección |
| Diseño / identidad | ✅ | LongevAi liquid glass (DESIGN.md), desplegado |
| Backend / API | ❌ 0% | 0 llamadas de red en el código |
| Persistencia | ⚠️ solo `localStorage` | por navegador, no compartida entre roles ni usuarios |
| Auth / permisos | ❌ | login falso (cualquier credencial), flag en localStorage |
| IA (Copilot) | ❌ simulada | respuestas guionizadas por palabra clave |
| Seguridad / cumplimiento | ❌ | son datos de salud (PHI) sin protección |
| Pruebas / CI/CD / observabilidad | ❌ | inexistentes |

**Problema central:** cada panel simula su parte del flujo pero **nada está conectado** — un dato que registra Enfermería no lo ve el Geriatra, y el reporte a la familia no consume datos reales.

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

**Stack recomendado (pragmático, alineado al VPS):**
- **Frontend:** el actual (React 19 + Vite). Se le añade una capa de datos (TanStack Query) y cliente HTTP; se reemplazan los mock/`localStorage` por llamadas reales.
- **Backend:** Node + **Fastify** (o NestJS si se prefiere estructura) como servicio systemd tras nginx `/api/`.
- **DB:** **PostgreSQL** + **Prisma** (migraciones versionadas). Cifrado en reposo.
- **Auth:** JWT de acceso + refresh, o sesiones con cookie httpOnly; hashing con argon2/bcrypt.
- **IA:** **Anthropic Claude API** (`claude-opus-4-8` / `claude-sonnet-5` según costo/latencia).
- **Archivos:** almacenamiento en disco del VPS (o S3-compatible) para fotos de galería y PDFs.
- **Alternativa acelerada:** Supabase (Postgres + Auth + Storage + Realtime gestionados) si se prioriza velocidad sobre autohospedaje.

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
- [ ] **Galería del Portal Familiar:** usa ícono `Camera` como placeholder; construir el componente de imagen/thumbnail cuando haya subida de fotos (Fase 4).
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
