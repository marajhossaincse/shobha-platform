import 'server-only'

import { cookies } from 'next/headers'
import { looksLikeToken } from '../tokens'

// The invitation link carries its token in the URL fragment. The invitation
// page reads it once in the browser, hands it to the server, and from then on
// it lives only in this httpOnly cookie while the Secretary signs up.

const COOKIE = 'shobha_invite'
const MAX_AGE_SECONDS = 24 * 60 * 60

export async function setInviteToken(token: string): Promise<void> {
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function getInviteToken(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value
  return looksLikeToken(value) ? value : null
}

export async function clearInviteToken(): Promise<void> {
  ;(await cookies()).delete(COOKIE)
}
