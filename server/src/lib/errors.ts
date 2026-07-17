import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { isProd } from '../config/env.js'

/**
 * One error envelope for the whole API, so the frontend has exactly one shape
 * to handle:
 *
 *   { "error": { "code": "NOT_FOUND", "message": "...", "details": [...],
 *                "requestId": "..." } }
 *
 * `message` is developer-facing English. It is NEVER shown to a user: the SPA
 * maps `code` to a localized ES/EN string. That is why the code is a stable
 * enum and not free text.
 */

export const ErrorCodes = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  STALE_WRITE: 409,
  VALIDATION_FAILED: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
} as const

export type ErrorCode = keyof typeof ErrorCodes

export class AppError extends Error {
  readonly code: ErrorCode
  readonly statusCode: number
  readonly details?: unknown

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = ErrorCodes[code]
    this.details = details
  }
}

export const badRequest = (m: string, d?: unknown) => new AppError('BAD_REQUEST', m, d)
export const unauthorized = (m = 'Authentication required') => new AppError('UNAUTHORIZED', m)
export const forbidden = (m = 'Not permitted') => new AppError('FORBIDDEN', m)
export const notFound = (m = 'Resource not found') => new AppError('NOT_FOUND', m)
export const conflict = (m: string, d?: unknown) => new AppError('CONFLICT', m, d)

interface ErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
    requestId: string
  }
}

export function errorHandler(
  err: FastifyError | AppError | ZodError,
  req: FastifyRequest,
  reply: FastifyReply,
): void {
  const requestId = req.id

  if (err instanceof AppError) {
    // Expected, handled conditions — info, not error.
    req.log.info({ code: err.code, requestId }, err.message)
    const body: ErrorBody = {
      error: { code: err.code, message: err.message, details: err.details, requestId },
    }
    void reply.status(err.statusCode).send(body)
    return
  }

  if (err instanceof ZodError) {
    req.log.info({ requestId }, 'request validation failed')
    const body: ErrorBody = {
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed',
        // Field paths only — never echo the submitted values back (they may be PHI).
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        requestId,
      },
    }
    void reply.status(422).send(body)
    return
  }

  const status = (err as FastifyError).statusCode ?? 500

  if (status >= 500) {
    // Unexpected. This is what pages someone.
    req.log.error({ err, requestId }, 'unhandled error')
  } else {
    req.log.info({ err: err.message, requestId }, 'request error')
  }

  const body: ErrorBody = {
    error: {
      code: status >= 500 ? 'INTERNAL' : ((err as FastifyError).code ?? 'BAD_REQUEST'),
      // Never leak internals (stack, SQL, table names) to a client in prod.
      message: status >= 500 && isProd ? 'Internal server error' : err.message,
      requestId,
    },
  }
  void reply.status(status).send(body)
}
