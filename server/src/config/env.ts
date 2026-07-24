import { z } from 'zod'

/**
 * Env is parsed and validated ONCE at boot. If anything is missing or
 * malformed the process refuses to start — we never want a half-configured
 * API touching health data.
 */

// `z.coerce.boolean()` is a trap: Boolean("false") === true. Parse explicitly.
const envBool = (defaultValue: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(defaultValue)
    .transform((v) => v === 'true')

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().positive().max(65535).default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required (see .env.example)'),

  // 32 chars is the floor; generate 48 random bytes in practice.
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be >= 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be >= 32 chars'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('30d'),
  COOKIE_DOMAIN: z.string().optional(),

  CORS_ORIGIN: z.string().optional(),

  // The ONLY base used to build user-facing links (password reset emails).
  // Never derived from request headers — Origin/Host are attacker-controlled
  // and a poisoned reset link is an account takeover once SMTP is live.
  APP_BASE_URL: z.string().url().default('http://localhost:5173'),

  ANTHROPIC_API_KEY: z.string().optional(),
  AI_MODEL_PRIMARY: z.string().default('claude-opus-4-8'),
  AI_MODEL_FAST: z.string().default('claude-sonnet-5'),
  // Hard monthly cap on external AI spend per org. 0 = block ALL AI spend
  // (fails closed — never "unlimited"); a positive number is the USD ceiling.
  // nonnegative so it can never be disabled by a plausible typo.
  AI_MONTHLY_SPEND_CAP_USD: z.coerce.number().nonnegative().default(50),

  // Safety gates — see roadmap §9. Default CLOSED.
  ALLOW_REAL_PHI: envBool('false'),
  DEMO_MODE: envBool('false'),

  UPLOAD_DIR: z.string().default('./var/uploads'),
  BACKUP_DIR: z.string().default('./var/backups'),
  BACKUP_GPG_RECIPIENT: z.string().optional(),

  // Outbound email. Until SMTP_URL is set, reports are written to OUTBOX_DIR as
  // inspectable files (a dev/staging mailer) instead of being sent — the same
  // "real now, swap the provider later" pattern as the AI copilot.
  OUTBOX_DIR: z.string().default('./var/outbox'),
  SMTP_URL: z.string().optional(),
})

export type Env = z.infer<typeof EnvSchema>

function loadEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env)
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n')
    // Deliberately not using the logger: it depends on env.
    console.error(`\nInvalid environment configuration:\n${details}\n\nSee server/.env.example\n`)
    process.exit(1)
  }

  const env = parsed.data

  // Refuse the two most dangerous misconfigurations outright.
  if (env.NODE_ENV === 'production' && env.DEMO_MODE) {
    console.error('\nDEMO_MODE must never be true in production.\n')
    process.exit(1)
  }
  if (env.ALLOW_REAL_PHI && env.NODE_ENV !== 'production') {
    console.error('\nALLOW_REAL_PHI may only be enabled in production.\n')
    process.exit(1)
  }
  if (env.NODE_ENV === 'production' && env.APP_BASE_URL.startsWith('http://localhost')) {
    console.error('\nAPP_BASE_URL must be set to the real HTTPS origin in production (reset links are built from it).\n')
    process.exit(1)
  }

  return env
}

export const env = loadEnv()
export const isProd = env.NODE_ENV === 'production'
