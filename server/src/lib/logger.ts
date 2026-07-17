import { pino } from 'pino'
import { env, isProd } from '../config/env.js'

/**
 * Structured logging with PHI redaction.
 *
 * This is a health-data system: logs get shipped off-box, sit in files, and end
 * up in support tickets. Nothing that identifies a resident or authenticates a
 * user may reach them. When in doubt, log an ID, not a value.
 */
const REDACT_PATHS = [
  // Credentials / session material
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.tokenHash',
  'password',
  'passwordHash',
  // Direct identifiers / PHI
  '*.firstName',
  '*.lastName',
  '*.fullName',
  '*.birthDate',
  '*.email',
  '*.notes',
  '*.profile',
  '*.value', // vital sign readings
  '*.grantedByName',
]

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: REDACT_PATHS,
    censor: '[redacted]',
  },
  // Human-readable in dev; JSON lines in prod for the log shipper.
  transport: isProd
    ? undefined
    : {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
      },
  base: { service: 'longevai-api' },
})

export type Logger = typeof logger
