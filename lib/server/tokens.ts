import 'server-only'

import { createHash, randomBytes } from 'node:crypto'

// Tokens for invitation and MD confirmation links. The plain token goes only
// into the link; the database keeps its SHA-256 hash, so a database leak
// does not leak usable links.

export const TOKEN_TTL_DAYS = 7

export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function createToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: hashToken(token) }
}

/** A plausible token shape, checked before touching the database. */
export function looksLikeToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)
}

export function tokenExpiry(now: Date): Date {
  return new Date(now.getTime() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000)
}
