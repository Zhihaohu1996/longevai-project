import Fastify, { type FastifyInstance, type FastifyBaseLogger } from 'fastify'
import cookie from '@fastify/cookie'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import { randomUUID } from 'node:crypto'
import { env, isProd } from './config/env.js'
import { logger } from './lib/logger.js'
import { errorHandler } from './lib/errors.js'
import { forbidden } from './lib/errors.js'
import { healthRoutes } from './modules/health/health.routes.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { userRoutes } from './modules/users/users.routes.js'
import { residentRoutes } from './modules/residents/residents.routes.js'
import { vitalRoutes } from './modules/vitals/vitals.routes.js'
import { alertRoutes } from './modules/alerts/alerts.routes.js'
import { mealRoutes } from './modules/meals/meals.routes.js'
import { medicationRoutes } from './modules/medications/medications.routes.js'
import { incidentRoutes } from './modules/incidents/incidents.routes.js'
import { assessmentRoutes } from './modules/assessments/assessments.routes.js'
import { noteRoutes } from './modules/notes/notes.routes.js'
import { carecycleRoutes } from './modules/carecycle/carecycle.routes.js'
import { sessionRoutes } from './modules/sessions/sessions.routes.js'
import { messageRoutes } from './modules/messages/messages.routes.js'
import { visitRoutes } from './modules/visits/visits.routes.js'
import { mediaRoutes } from './modules/media/media.routes.js'
import { menuRoutes } from './modules/menu/menu.routes.js'
import { financeRoutes } from './modules/finance/finance.routes.js'
import { consentRoutes } from './modules/consents/consents.routes.js'
import { auditRoutes } from './modules/audit/audit.routes.js'
import { overviewRoutes } from './modules/overview/overview.routes.js'
import { reportRoutes } from './modules/reports/reports.routes.js'
import { wellnessRoutes } from './modules/wellness/wellness.routes.js'
import { copilotRoutes } from './modules/copilot/copilot.routes.js'
import { realtimeRoutes } from './modules/realtime/realtime.routes.js'

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    // pino's Logger and Fastify's FastifyBaseLogger are structurally compatible
    // at runtime; the cast keeps the instance at the default generic so route
    // plugins typed as plain `FastifyInstance` register cleanly.
    loggerInstance: logger as unknown as FastifyBaseLogger,
    // Correlation ID: echoed in every error envelope so a user can report
    // "request 0f3a…" and we can find that exact line in the logs.
    genReqId: (req) => (req.headers['x-request-id'] as string) ?? randomUUID(),
    trustProxy: true, // behind nginx — required for a correct req.ip
    bodyLimit: 1_048_576, // 1 MiB
  })

  await app.register(helmet, {
    // The SPA is served by nginx, not here; this API returns JSON only.
    contentSecurityPolicy: false,
  })

  await app.register(cookie, {
    parseOptions: { httpOnly: true, sameSite: 'lax', secure: isProd },
  })

  await app.register(rateLimit, {
    // The E2E suite drives 30+ dashboard loads from one IP inside a minute —
    // give dev the same headroom the auth scope already gets; prod stays tight.
    max: isProd ? 300 : 1500,
    timeWindow: '1 minute',
    // Login is bruteforce-able; it gets its own tighter budget below.
    keyGenerator: (req) => req.ip,
  })

  /**
   * CSRF defence-in-depth. SameSite=Lax already stops a cross-site form POST
   * from carrying our cookies; this rejects any state-changing request whose
   * Origin is not us. (A double-submit token is Week-3 hardening.)
   */
  app.addHook('onRequest', async (req) => {
    if (!isProd || !MUTATING.has(req.method)) return
    const origin = req.headers.origin
    if (!origin) return // non-browser client (curl, server-to-server)
    const host = req.headers.host
    if (!host) return
    // EXACT host comparison — a suffix match (`endsWith`) would accept
    // `https://evil-ourdomain.com` for host `ourdomain.com`.
    let originHost: string
    try {
      originHost = new URL(origin).host
    } catch {
      req.log.warn({ origin, host }, 'malformed Origin on mutation blocked')
      throw forbidden('Cross-origin request rejected')
    }
    if (originHost !== host) {
      req.log.warn({ origin, host }, 'cross-origin mutation blocked')
      throw forbidden('Cross-origin request rejected')
    }
  })

  app.setErrorHandler(errorHandler)

  app.setNotFoundHandler((req, reply) => {
    void reply.status(404).send({
      error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.url}`, requestId: req.id },
    })
  })

  // Everything is versioned from day one: /api/v1/*. nginx proxies /api/ here.
  await app.register(
    async (v1) => {
      await v1.register(healthRoutes)
      await v1.register(async (scoped) => {
        // Tighter budget on credential endpoints — brute-force defence in prod.
        // Dev/demo needs headroom to switch between many roles quickly without
        // tripping "too many attempts", so relax it off-production only.
        // (The E2E suite alone makes ~4 auth calls × 30 fresh contexts a minute.)
        await scoped.register(rateLimit, { max: isProd ? 10 : 300, timeWindow: '1 minute' })
        await scoped.register(authRoutes)
      })
      // Domain routes (all enforce requireAuth + permission + org/resident scope).
      await v1.register(userRoutes)
      await v1.register(residentRoutes)
      await v1.register(vitalRoutes)
      await v1.register(alertRoutes)
      await v1.register(mealRoutes)
      await v1.register(medicationRoutes)
      await v1.register(incidentRoutes)
      await v1.register(assessmentRoutes)
      await v1.register(noteRoutes)
      await v1.register(carecycleRoutes)
      await v1.register(sessionRoutes)
      await v1.register(messageRoutes)
      await v1.register(visitRoutes)
      await v1.register(mediaRoutes)
      await v1.register(menuRoutes)
      await v1.register(financeRoutes)
      await v1.register(consentRoutes)
      await v1.register(auditRoutes)
      await v1.register(overviewRoutes)
      await v1.register(reportRoutes)
      await v1.register(wellnessRoutes)
      await v1.register(copilotRoutes)
      await v1.register(realtimeRoutes)
    },
    { prefix: '/api/v1' },
  )

  logger.info({ env: env.NODE_ENV, demoMode: env.DEMO_MODE }, 'app built')
  return app
}
