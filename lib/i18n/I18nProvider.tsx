'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import type { Locale } from './config'
import type { Dictionary } from './dictionaries'
import { createTranslator, type Translator } from './translator'

const I18nContext = createContext<Translator | null>(null)

/**
 * Receives the active locale and its dictionary from the root layout (a
 * Server Component). Only the active language is sent to the browser. When the
 * language changes, the layout re-renders and passes new props here, so client
 * state such as half-filled forms is kept.
 */
export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale
  dictionary: Dictionary
  children: ReactNode
}) {
  const translator = useMemo(() => createTranslator(locale, dictionary), [locale, dictionary])
  return <I18nContext.Provider value={translator}>{children}</I18nContext.Provider>
}

export function useI18n(): Translator {
  const translator = useContext(I18nContext)
  if (!translator) {
    throw new Error('useI18n must be used inside <I18nProvider>')
  }
  return translator
}
