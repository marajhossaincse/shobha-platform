import 'server-only'

import { dictionaries } from '@/lib/i18n/dictionaries'
import type { Email } from '../adapters/mailer'

// Emails go out in English and Bangla together: we do not know which the
// recipient reads, and the code email from Supabase does the same.

type EmailKey = keyof (typeof dictionaries)['en']['emails']

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}

function dhakaDate(date: Date, locale: 'en' | 'bn'): string {
  return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'Asia/Dhaka',
  }).format(date)
}

function bilingual(
  key: EmailKey,
  to: string,
  values: Record<string, string>,
  expiresAt?: Date
): Email {
  const parts = (['en', 'bn'] as const).map((locale) => {
    const t = dictionaries[locale].emails[key]
    const all = expiresAt ? { ...values, expires: dhakaDate(expiresAt, locale) } : values
    return { subject: fill(t.subject, all), body: fill(t.body, all) }
  })
  return {
    to,
    subject: parts[0].subject,
    text: `${parts[0].body}\n\n----------\n\n${parts[1].body}\n`,
  }
}

export function mdConfirmationEmail(input: {
  to: string
  mdName: string
  secretaryName: string
  companyName: string
  link: string
  expiresAt: Date
}): Email {
  return bilingual(
    'mdConfirmation',
    input.to,
    { md: input.mdName, secretary: input.secretaryName, company: input.companyName, link: input.link },
    input.expiresAt
  )
}

export function secretaryInviteEmail(input: {
  to: string
  secretaryName: string
  mdName: string
  companyName: string
  link: string
  expiresAt: Date
}): Email {
  return bilingual(
    'secretaryInvite',
    input.to,
    { secretary: input.secretaryName, md: input.mdName, company: input.companyName, link: input.link },
    input.expiresAt
  )
}

/** To the Secretary: the MD confirmed them; SHOBHA checks the papers next. */
export function mdConfirmedEmail(input: {
  to: string
  secretaryName: string
  mdName: string
  companyName: string
  link: string
}): Email {
  return bilingual('mdConfirmed', input.to, {
    secretary: input.secretaryName,
    md: input.mdName,
    company: input.companyName,
    link: input.link,
  })
}

/** To the Secretary: the MD declined, with their reason. */
export function mdDeclinedEmail(input: {
  to: string
  secretaryName: string
  companyName: string
  reason: string
}): Email {
  return bilingual('mdDeclined', input.to, {
    secretary: input.secretaryName,
    company: input.companyName,
    reason: input.reason,
  })
}
