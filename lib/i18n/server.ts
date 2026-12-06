import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { LOCALE_COOKIE, defaultLocale, isLocale, matchAcceptLanguage, type Locale } from './config'
import { dictionaries } from './dictionaries'
import { createTranslator } from './translator'

/**
 * The visitor's language: the saved cookie if valid, otherwise the browser's
 * Accept-Language preference, otherwise English. Cached per request.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value
  if (isLocale(saved)) return saved

  const preferred = matchAcceptLanguage((await headers()).get('accept-language'))
  return preferred ?? defaultLocale
})

export async function getDictionary() {
  return dictionaries[await getLocale()]
}

export async function getTranslator() {
  const locale = await getLocale()
  return createTranslator(locale, dictionaries[locale])
}
