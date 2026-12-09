import 'server-only'

import { dictionaries } from '@/lib/i18n/dictionaries'
import type { Email } from '../adapters/mailer'

// Emails go out in English and Bangla together: we do not know which the
// recipient reads, and the code email from Supabase does the same.

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}

function dhakaDate(date: Date, locale: 'en' | 'bn'): string {
  return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'Asia/Dhaka',
  }).format(date)
}

export function mdConfirmationEmail(input: {
  to: string
  mdName: string
  secretaryName: string
  companyName: string
  link: string
  expiresAt: Date
}): Email {
  const parts = (['en', 'bn'] as const).map((locale) => {
    const t = dictionaries[locale].emails.mdConfirmation
    const values = {
      md: input.mdName,
      secretary: input.secretaryName,
      company: input.companyName,
      link: input.link,
      expires: dhakaDate(input.expiresAt, locale),
    }
    return { subject: fill(t.subject, values), body: fill(t.body, values) }
  })
  return {
    to: input.to,
    subject: parts[0].subject,
    text: `${parts[0].body}\n\n----------\n\n${parts[1].body}\n`,
  }
}

export function secretaryInviteEmail(input: {
  to: string
  secretaryName: string
  mdName: string
  companyName: string
  link: string
  expiresAt: Date
}): Email {
  const parts = (['en', 'bn'] as const).map((locale) => {
    const t = dictionaries[locale].emails.secretaryInvite
    const values = {
      secretary: input.secretaryName,
      md: input.mdName,
      company: input.companyName,
      link: input.link,
      expires: dhakaDate(input.expiresAt, locale),
    }
    return { subject: fill(t.subject, values), body: fill(t.body, values) }
  })
  return {
    to: input.to,
    subject: parts[0].subject,
    text: `${parts[0].body}\n\n----------\n\n${parts[1].body}\n`,
  }
}
