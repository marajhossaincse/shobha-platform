import 'server-only'

import { cookies } from 'next/headers'
import type { CompanyRole } from './permissions'

// Between step 1 (account created) and step 2 (email confirmed) the visitor
// has no session yet. This cookie remembers which email the code was sent to.
// It holds no secret: changing it only changes which email a code is checked
// against, and the code is still needed. The password is never stored.

const COOKIE = 'shobha_pending_signup'
const MAX_AGE_SECONDS = 60 * 60 // the code itself expires after 10 minutes

export type PendingSignup = { email: string; role: CompanyRole }

export async function setPendingSignup(value: PendingSignup): Promise<void> {
  ;(await cookies()).set(COOKIE, JSON.stringify(value), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function getPendingSignup(): Promise<PendingSignup | null> {
  const raw = (await cookies()).get(COOKIE)?.value
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<PendingSignup>
    if (typeof value.email !== 'string' || !value.email.includes('@')) return null
    if (value.role !== 'md' && value.role !== 'secretary') return null
    return { email: value.email, role: value.role }
  } catch {
    return null
  }
}

export async function clearPendingSignup(): Promise<void> {
  ;(await cookies()).delete(COOKIE)
}
