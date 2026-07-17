import 'fastify'
import type { Role, Language } from '@prisma/client'

declare module 'fastify' {
  interface FastifyRequest {
    /**
     * Populated by the `requireAuth` preHandler. Absent on public routes.
     * Never trust anything the client sends about identity — this is the only
     * authority.
     */
    user?: {
      id: string
      orgId: string
      role: Role
      language: Language
    }
  }
}
