import type { ReactNode } from 'react'
import type { Locale } from './config'
import type { Dictionary } from './dictionaries'
import { formatDate, formatNumber, interpolate, interpolateRich } from './format'

export type ErrorLike = { code?: string | null; message?: string | null } | null | undefined

/**
 * Bundles the active dictionary with locale-aware helpers. Used by Server
 * Components (via getTranslator) and Client Components (via useI18n).
 */
export function createTranslator(locale: Locale, dict: Dictionary) {
  // Numbers passed as placeholder values are written in the locale's digits.
  const localise = <T,>(value: T) =>
    typeof value === 'number' ? formatNumber(locale, value) : value

  const format = (template: string, values: Record<string, string | number> = {}) =>
    interpolate(
      template,
      Object.fromEntries(Object.entries(values).map(([key, value]) => [key, localise(value)]))
    )

  const rich = (template: string, values: Record<string, ReactNode>) =>
    interpolateRich(
      template,
      Object.fromEntries(Object.entries(values).map(([key, value]) => [key, localise(value)]))
    )

  return {
    locale,
    dict,
    format,
    rich,
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(locale, value, options),
    date: (value: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      formatDate(locale, value, options),
    /** Two numbers as a clock reading, e.g. 0:45 or ০:৪৫. */
    clock: (first: number, second: number) =>
      `${formatNumber(locale, first, { useGrouping: false })}:${formatNumber(locale, second, {
        minimumIntegerDigits: 2,
        useGrouping: false,
      })}`,
    stepOf: (current: number, total: number) => format(dict.common.stepOf, { current, total }),
    /**
     * Message for an error: the translation of a known code, otherwise the
     * error's own message, otherwise the fallback.
     */
    error: (error: ErrorLike, fallback: string) => {
      const code = error?.code
      if (code && Object.prototype.hasOwnProperty.call(dict.errors, code)) {
        return dict.errors[code as keyof Dictionary['errors']]
      }
      return error?.message || fallback
    },
  }
}

export type Translator = ReturnType<typeof createTranslator>
