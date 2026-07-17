import { hash, verify, Algorithm } from '@node-rs/argon2'

/**
 * Password hashing — argon2id at OWASP's recommended baseline
 * (m=19 MiB, t=2, p=1). Tuned on the target VPS, not guessed: if a login
 * takes noticeably longer than ~100ms there, raise timeCost rather than
 * lowering memoryCost — memory hardness is what defeats GPU cracking.
 */
const OPTIONS = {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19_456, // KiB (19 MiB)
  timeCost: 2,
  parallelism: 1,
} as const

export async function hashPassword(plaintext: string): Promise<string> {
  return hash(plaintext, OPTIONS)
}

/**
 * Verify a password. Returns false on a malformed/legacy hash rather than
 * throwing, so a corrupt row can never 500 the login endpoint.
 */
export async function verifyPassword(storedHash: string, plaintext: string): Promise<boolean> {
  try {
    return await verify(storedHash, plaintext)
  } catch {
    return false
  }
}
