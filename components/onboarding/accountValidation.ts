import type { Dictionary } from '@/lib/i18n/dictionaries'
import type { Translator } from '@/lib/i18n/translator'
import { PASSWORD_REQUIREMENTS } from '@/lib/types/onboarding'

// Validation results are stored as dictionary keys, not text, so messages
// follow the current language even after the visitor switches it.

export type AccountErrorKey = keyof Dictionary['onboarding']['account']['errors']
export type PasswordRuleKey = keyof Dictionary['onboarding']['account']['rules']

export function passwordRuleText(t: Translator, rule: PasswordRuleKey): string {
  const rules = t.dict.onboarding.account.rules
  return rule === 'minLength'
    ? t.format(rules.minLength, { count: PASSWORD_REQUIREMENTS.minLength })
    : rules[rule]
}

export function passwordRulesText(t: Translator, failed: PasswordRuleKey[]): string {
  return failed.map((rule) => passwordRuleText(t, rule)).join(t.dict.common.listSeparator)
}
