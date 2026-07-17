import { buildApp } from './app.js'
import { env } from './config/env.js'
import { logger } from './lib/logger.js'
import { prisma, disconnectPrisma } from './lib/prisma.js'

async function main(): Promise<void> {
  const app = await buildApp()

  // We deliberately do NOT hard-fail when the database is unreachable at boot:
  // systemd would restart-loop during a DB blip, and /health/ready already
  // reports the truth. Prisma connects lazily on the first query anyway.
  try {
    await prisma.$connect()
    logger.info('database connected')
  } catch (err) {
    logger.warn({ err }, 'database unreachable at boot — /health/ready will report not_ready')
  }

  await app.listen({ host: env.HOST, port: env.PORT })
  logger.info(`listening on http://${env.HOST}:${env.PORT}/api/v1/health`)

  // Graceful shutdown: stop accepting connections, drain, then close the pool.
  // systemd sends SIGTERM on `restart`; without this, in-flight writes are cut.
  const shutdown = (signal: string) => {
    return async () => {
      logger.info({ signal }, 'shutting down')
      try {
        await app.close()
        await disconnectPrisma()
        process.exit(0)
      } catch (err) {
        logger.error({ err }, 'error during shutdown')
        process.exit(1)
      }
    }
  }
  process.on('SIGTERM', shutdown('SIGTERM'))
  process.on('SIGINT', shutdown('SIGINT'))
}

main().catch((err) => {
  logger.fatal({ err }, 'failed to start')
  process.exit(1)
})
