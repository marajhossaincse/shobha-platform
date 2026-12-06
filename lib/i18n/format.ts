import { Fragment, createElement, type ReactNode } from 'react'
import { intlLocales, type Locale } from './config'

type Values = Record<string, string | number>

const PLACEHOLDER = /\{(\w+)\}/g

/**
 * Replace {name} placeholders in a translated string.
 * Unknown placeholders are left as they are, so a missing value is visible
 * rather than silently dropped.
 */
export function interpolate(template: string, values: Values = {}): string {
  return template.replace(PLACEHOLDER, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match
  )
}

/**
 * Like interpolate, but placeholders can be React nodes (links, <strong>).
 * Lets each language put the element where its grammar needs it.
 */
export function interpolateRich(template: string, values: Record<string, ReactNode>): ReactNode {
  const parts = template.split(PLACEHOLDER)
  // split() with one capture group alternates: text, key, text, key, ..., text
  return parts.map((part, index) => {
    if (index % 2 === 0) return part
    const node = Object.prototype.hasOwnProperty.call(values, part) ? values[part] : `{${part}}`
    return createElement(Fragment, { key: `${part}-${index}` }, node)
  })
}

export function formatNumber(
  locale: Locale,
  value: number,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(intlLocales[locale], options).format(value)
}

export function formatDate(
  locale: Locale,
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(intlLocales[locale], options).format(date)
}

/** Look up a translated label for a database enum value, falling back to the raw value. */
export function labelFor(labels: Record<string, string>, value: string | null | undefined, fallback: string): string {
  if (!value) return fallback
  return Object.prototype.hasOwnProperty.call(labels, value) ? labels[value] : value
}
