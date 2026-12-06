'use server'

import { cookies } from 'next/headers'
import { refresh } from 'next/cache'
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale } from './config'

/**
 * Save the visitor's language and re-render the current page in it.
 * Setting a cookie in a Server Action also clears the client router cache,
 * so pages prefetched in the old language are not shown afterwards.
 */
export async function setLocale(locale: string): Promise<void> {
  // Server Actions are public endpoints: accept only supported locales.
  if (!isLocale(locale)) return

  const cookieStore = await cookies()
  cookieStore.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  })

  refresh()
}
