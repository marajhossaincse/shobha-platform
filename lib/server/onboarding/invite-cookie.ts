import 'server-only'

import { cookies } from 'next/headers'
import { looksLikeToken } from '../tokens'

// Emailed links carry their token in the URL fragment. The page reads it once
// in the browser, hands it to the server, and from then on it lives only in
// an httpOnly cookie while the person signs up or signs in.

const MAX_AGE_SECONDS = 24 * 60 * 60

function linkTokenCookie(name: string) {
  return {
    async set(token: string): Promise<void> {
      ;(await cookies()).set(name, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: MAX_AGE_SECONDS,
      })
    },
    async get(): Promise<string | null> {
      const value = (await cookies()).get(name)?.value
      return looksLikeToken(value) ? value : null
    },
    async clear(): Promise<void> {
      ;(await cookies()).delete(name)
    },
  }
}

/** MD-first: the Secretary's invitation. */
export const inviteCookie = linkTokenCookie('shobha_invite')
/** Secretary-first: the MD's confirmation link. */
export const mdConfirmCookie = linkTokenCookie('shobha_md_confirm')

export const setInviteToken = inviteCookie.set
export const getInviteToken = inviteCookie.get
export const clearInviteToken = inviteCookie.clear
