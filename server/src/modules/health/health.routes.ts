import type { FastifyInstance } from 'fastify'
import { pingDatabase } from '../../lib/prisma.js'
import { env } from '../../config/env.js'

/**
 * Liveness vs readiness are deliberately different endpoints:
 *  - /health       always 200 if the process is up (what nginx/uptime polls)
 *  - /health/ready 503 if a dependency is down (what a deploy gate polls)
 * Conflating them means a brief DB blip restarts a healthy process.
 */
export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => {
    const dbUp = await pingDatabase()
    return {
      status: 'ok',
      service: 'longevai-api',
      env: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      time: new Date().toISOString(),
      database: dbUp ? 'up' : 'down',
      // Surfaced so a misconfigured pilot is obvious at a glance.
      flags: {
        demoMode: env.DEMO_MODE,
        allowRealPhi: env.ALLOW_REAL_PHI,
      },
    }
  })

  app.get('/health/ready', async (_req, reply) => {
    const dbUp = await pingDatabase()
    if (!dbUp) {
      return reply.status(503).send({ status: 'not_ready', database: 'down' })
    }
    return { status: 'ready', database: 'up' }
  })
}
