import { PrismaClient } from '@prisma/client'
import { env, isProd } from '../config/env.js'
import { logger } from './logger.js'

/**
 * Prisma client singleton.
 *
 * Note the UTC discipline: the process runs with TZ=UTC (set in the systemd
 * unit) and the MariaDB session is pinned to '+00:00' by the connection URL
 * documented in the runbook. Mexico observes no DST today, but pinning UTC at
 * both ends means a future tz change can never silently shift a medication
 * timestamp.
 */
export const prisma = new PrismaClient({
  log: isProd
    ? [{ emit: 'event', level: 'warn' }, { emit: 'event', level: 'error' }]
    : [{ emit: 'event', level: 'warn' }, { emit: 'event', level: 'error' }],
})

prisma.$on('warn', (e) => logger.warn({ prisma: e.message }, 'prisma warning'))
prisma.$on('error', (e) => logger.error({ prisma: e.message }, 'prisma error'))

export async function connectPrisma(): Promise<void> {
  await prisma.$connect()
  logger.info('database connected')
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect()
  logger.info('database disconnected')
}

/** Cheap liveness probe for /health. */
export async function pingDatabase(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch (err) {
    logger.error({ err }, 'database ping failed')
    return false
  }
}

export { env }
