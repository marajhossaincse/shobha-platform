// Password rules shared by the sign-up forms and the server. Safe to use in
// client and server code. Results are rule keys from
// dict.onboarding.account.rules, never text.

import { PASSWORD_REQUIREMENTS } from '@/lib/types/onboarding'

export type PasswordRule = 'minLength' | 'number' | 'capital' | 'notNameOrEmail'

// Parts of a name or email shorter than this are too common to block
// (e.g. "MD", "Al").
const MIN_PERSONAL_PART = 3

function personalParts(fullName: string, email: string): string[] {
  const nameParts = fullName.toLowerCase().split(/\s+/)
  const localPart = email.toLowerCase().split('@')[0] ?? ''
  const emailParts = [localPart, ...localPart.split(/[._+\-]+/)]
  return [...nameParts, ...emailParts].filter((part) => part.length >= MIN_PERSONAL_PART)
}

export function failedPasswordRules(
  password: string,
  personal: { fullName?: string; email?: string } = {}
): PasswordRule[] {
  const failed: PasswordRule[] = []
  if (password.length < PASSWORD_REQUIREMENTS.minLength) failed.push('minLength')
  if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) failed.push('number')
  if (PASSWORD_REQUIREMENTS.requireCapital && !/[A-Z]/.test(password)) failed.push('capital')

  if (PASSWORD_REQUIREMENTS.cannotContainNameOrEmail) {
    const lower = password.toLowerCase()
    const parts = personalParts(personal.fullName ?? '', personal.email ?? '')
    if (parts.some((part) => lower.includes(part))) failed.push('notNameOrEmail')
  }
  return failed
}
