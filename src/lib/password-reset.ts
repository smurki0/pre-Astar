/**
 * Server-only helpers for one-time password-reset tokens.
 *
 * Flow: an admin issues a link from Admin > Users and sends it to the
 * customer over WhatsApp. The raw token (32 random bytes, base64url) exists
 * only in that link; the database stores its SHA-256 hash, a 2-hour expiry
 * and a used flag. Never log the raw token or the full reset URL.
 */

import { createHash, randomBytes, timingSafeEqual } from 'crypto'

export const RESET_TOKEN_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours

/** Generate a fresh raw token (256 bits of entropy) + its stored hash. */
export function generateResetToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, tokenHash: hashResetToken(token) }
}

export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/**
 * Constant-time check that a presented token matches a stored hash. The row
 * is looked up by hash (indexed), so this is defence-in-depth rather than
 * the primary comparison.
 */
export function resetTokenMatches(token: string, storedHash: string): boolean {
  const presented = Buffer.from(hashResetToken(token), 'hex')
  const stored = Buffer.from(storedHash, 'hex')
  if (presented.length !== stored.length) return false
  return timingSafeEqual(presented, stored)
}

/**
 * True when Prisma reports the PasswordResetToken table/column is missing —
 * i.e. the migration has not been applied yet (the Vercel build runs
 * `prisma generate && next build`, never `migrate deploy`). Lets the admin
 * endpoint fail with a clear, actionable error instead of a bare 500.
 */
export function isMissingResetTableError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code
  if (code === 'P2021' || code === 'P2022') return true
  const message = error instanceof Error ? error.message : ''
  return /PasswordResetToken/.test(message) && /does not exist|not exist/i.test(message)
}
