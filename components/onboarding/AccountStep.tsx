'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { passwordRuleText, passwordRulesText } from '@/components/onboarding/accountValidation'
import { createAccountAction } from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ServiceErrorCode } from '@/lib/server/result'
import {
  accountSchema,
  parseInput,
  type FieldErrors,
} from '@/lib/validations/onboarding'
import { failedPasswordRules, type PasswordRule } from '@/lib/validations/password'

type Role = 'secretary' | 'md'

const PASSWORD_RULES: PasswordRule[] = ['minLength', 'number', 'capital', 'notNameOrEmail']

export function AccountStep({ role, initialEmail = '' }: { role: Role; initialEmail?: string }) {
  const router = useRouter()
  const i18n = useI18n()
  const { dict, rich, stepOf } = i18n
  const a = dict.onboarding.account
  const v = dict.validation

  const [form, setForm] = useState({
    fullName: '',
    email: initialEmail,
    mobile: '',
    password: '',
    confirmPassword: '',
    agreedToTerms: false,
    authorisedToAct: false,
  })
  // Codes, not text, so messages follow the language switcher.
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<ServiceErrorCode | null>(null)
  const [pending, startTransition] = useTransition()

  const steps = buildOnboardingSteps(role, 1, dict)
  const failedRules = failedPasswordRules(form.password, form)
  const errorFor = (field: string) => {
    const code = fieldErrors[field]
    if (!code) return undefined
    if (code === 'passwordWeak' && failedRules.length > 0) {
      return passwordRulesText(i18n, failedRules)
    }
    return v[code]
  }

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    // Unchecked form values; parseInput below decides whether they are valid.
    const input = {
      role,
      ...form,
      authorisedToAct: role === 'secretary' ? form.authorisedToAct : undefined,
    }

    // Same rules as the server, for instant feedback. The server checks again.
    const checked = parseInput(accountSchema, input)
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors)
      return
    }
    setFieldErrors({})

    startTransition(async () => {
      const result = await createAccountAction(input)
      if (result.ok) {
        router.push(result.data.next)
        return
      }
      if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      if (result.code !== 'invalid_input') setFormError(result.code)
    })
  }

  const otherRole: Role = role === 'secretary' ? 'md' : 'secretary'
  const roleButton = (r: Role) =>
    r === role
      ? 'flex-1 px-4 py-3 border-2 border-blue-600 bg-blue-50 text-blue-700 rounded-lg font-medium text-sm'
      : 'flex-1 px-4 py-3 border border-slate-300 bg-white text-slate-600 rounded-lg font-medium text-sm hover:bg-slate-50'

  return (
    <OnboardingLayout steps={steps} currentStep={1} role={role}>
      <div className="bg-white">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {dict.common.back}
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            {stepOf(1, ONBOARDING_TOTAL_STEPS)}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            {role === 'secretary' ? a.secretaryTitle : a.mdTitle}
          </h1>
          <p className="text-base text-slate-600">{a.intro}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {formError && (
            <FormAlert>
              {dict.errors[formError]}
              {formError === 'email_exists' && (
                <>
                  {' '}
                  <Link href="/auth/login" className="font-semibold underline">
                    {dict.common.signIn}
                  </Link>
                </>
              )}
            </FormAlert>
          )}

          {/* Role */}
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-3">{a.joiningAs}</span>
            <div className="flex gap-3">
              {(['secretary', 'md'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={r === role}
                  onClick={r === role ? undefined : () => router.push(`/onboarding/${otherRole}/step1`)}
                  className={roleButton(r)}
                >
                  {dict.roles[r]}
                </button>
              ))}
              <button
                type="button"
                disabled
                className="flex-1 px-4 py-3 border border-slate-200 bg-white text-slate-400 rounded-lg font-medium text-sm cursor-not-allowed"
              >
                {a.invited} · <span>{dict.common.later}</span>
              </button>
            </div>
          </div>

          <FormInput
            label={a.fullName}
            type="text"
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => set('fullName', e.target.value)}
            error={errorFor('fullName')}
            helpText={a.fullNameHelp}
            placeholder={a.fullNamePlaceholder}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label={a.workEmail}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              error={errorFor('email')}
              placeholder="name@yourcompany.com"
            />
            <div className="space-y-1.5">
              <label htmlFor="mobile" className="block text-sm font-medium text-slate-700">
                {a.mobileNumber}
              </label>
              <div className="flex gap-2">
                <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">
                  +880
                </div>
                <input
                  id="mobile"
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="tel"
                  value={form.mobile}
                  onChange={(e) => set('mobile', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.mobile)}
                  className={`flex-1 min-w-0 px-4 py-2.5 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    fieldErrors.mobile ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="1XXX-XXXXXX"
                />
              </div>
              {fieldErrors.mobile && <p className="text-xs text-red-600">{errorFor('mobile')}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label={a.password}
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              error={errorFor('password')}
            />
            <FormInput
              label={a.confirmPassword}
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => set('confirmPassword', e.target.value)}
              error={errorFor('confirmPassword')}
            />
          </div>

          <ul className="flex flex-wrap gap-3 text-xs text-slate-600">
            {PASSWORD_RULES.map((rule) => (
              <li
                key={rule}
                className={form.password && !failedRules.includes(rule) ? 'text-green-600' : ''}
              >
                {passwordRuleText(i18n, rule)}
              </li>
            ))}
          </ul>

          <div className="bg-slate-50 rounded-lg p-6 space-y-4 border border-slate-200">
            <div className="font-medium text-slate-900 mb-3">{a.agreementTitle}</div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.agreedToTerms}
                onChange={(e) => set('agreedToTerms', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">
                {rich(a.agreeTerms, {
                  terms: (
                    <a href="#" className="text-blue-600 hover:underline">
                      {a.terms}
                    </a>
                  ),
                  privacy: (
                    <a href="#" className="text-blue-600 hover:underline">
                      {a.privacyPolicy}
                    </a>
                  ),
                })}
              </span>
            </label>
            {fieldErrors.agreedToTerms && (
              <p className="text-xs text-red-600">{errorFor('agreedToTerms')}</p>
            )}

            {role === 'secretary' && (
              <>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.authorisedToAct}
                    onChange={(e) => set('authorisedToAct', e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700">{a.authorised}</span>
                </label>
                {fieldErrors.authorisedToAct && (
                  <p className="text-xs text-red-600">{errorFor('authorisedToAct')}</p>
                )}
              </>
            )}
          </div>

          <div className="pt-4">
            <Button type="submit" loading={pending} fullWidth>
              {a.submit}
            </Button>
          </div>

          <div className="text-center text-sm text-slate-600">
            {dict.common.alreadyHaveAccount}{' '}
            <Link href="/auth/login" className="text-blue-600 hover:underline font-semibold">
              {dict.common.signIn}
            </Link>
          </div>
        </form>
      </div>
    </OnboardingLayout>
  )
}
