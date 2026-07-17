import { z } from 'zod'

/**
 * Offset pagination. Simple and good enough for a single facility's data
 * volumes; if a list ever grows past a few thousand rows we switch that
 * endpoint to cursor pagination (deferred — see the roadmap backlog).
 */
export const PageQuery = z.object({
  skip: z.coerce.number().int().min(0).default(0),
  take: z.coerce.number().int().min(1).max(200).default(50),
})

export interface Paginated<T> {
  data: T[]
  page: { skip: number; take: number; total: number }
}

export function paginated<T>(data: T[], total: number, skip: number, take: number): Paginated<T> {
  return { data, page: { skip, take, total } }
}
