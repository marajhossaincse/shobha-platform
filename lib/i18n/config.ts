// Shared i18n configuration. Safe to import from server and client code.

export const locales = ['en', 'bn'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

// Cookie that stores the visitor's chosen language. It is set only by the
// setLocale Server Action, so the browser never needs to read it.
export const LOCALE_COOKIE = 'NEXT_LOCALE'

// One year, in seconds.
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

// BCP 47 tags used for Intl number and date formatting. en-GB gives
// day/month/year dates, which matches the DD/MM/YYYY inputs in the app.
// bn-BD formats with Bengali digits (০-৯).
export const intlLocales: Record<Locale, string> = {
  en: 'en-GB',
  bn: 'bn-BD',
}

// Labels for the language switcher, each written in its own language.
export const localeLabels: Record<Locale, string> = {
  en: 'EN',
  bn: 'বাংলা',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value)
}

/**
 * Pick the best supported locale from an Accept-Language header, honouring
 * q-values. Returns null when nothing matches, so the caller can fall back.
 * Example: "bn-BD,bn;q=0.9,en-US;q=0.8" -> "bn".
 */
export function matchAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null

  const ranges = header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';')
      let quality = 1
      for (const param of params) {
        const [key, value] = param.trim().split('=')
        if (key === 'q') {
          const parsed = Number(value)
          quality = Number.isFinite(parsed) ? parsed : 0
        }
      }
      return { language: tag.trim().toLowerCase().split('-')[0], quality, index }
    })
    .filter((range) => range.language && range.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)

  for (const range of ranges) {
    if (isLocale(range.language)) return range.language
  }
  return null
}
