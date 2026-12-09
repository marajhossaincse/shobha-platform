'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { inviteSecretaryAction } from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ServiceErrorCode } from '@/lib/server/result'
import { parseInput, secretaryDetailsSchema, type FieldErrors } from '@/lib/validations/onboarding'

export type InvitedSecretary = { fullName: string; email: string; mobile: string }

/** Step 4 for the MD. With `sent`, an invitation is out and sending again replaces it. */
export function InviteSecretaryStep({ sent }: { sent: InvitedSecretary | null }) {
  const router = useRouter()
  const { dict, stepOf } = useI18n()
  const s = dict.onboarding.secretaryDetails
  const t = dict.onboarding.invitation
  const steps = buildOnboardingSteps('md', 4, dict)

  const [form, setForm] = useState<InvitedSecretary>(
    sent
      ? { ...sent, mobile: sent.mobile.startsWith('+880') ? sent.mobile.slice(4) : sent.mobile }
      : { fullName: '', email: '', mobile: '' }
  )
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<ServiceErrorCode | null>(null)
  const [saving, startSave] = useTransition()
  const errorFor = (field: string) => (fieldErrors[field] ? dict.validation[fieldErrors[field]] : undefined)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const checked = parseInput(secretaryDetailsSchema, form)
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors)
      return
    }
    setFieldErrors({})
    startSave(async () => {
      const result = await inviteSecretaryAction(form)
      if (result.ok) {
        router.push(result.data.next)
        return
      }
      if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      if (result.code !== 'invalid_input') setFormError(result.code)
    })
  }

  return (
    <OnboardingLayout steps={steps} currentStep={4} role="md">
      <div className="bg-white">
        <button
          type="button"
          onClick={() => router.push('/onboarding/md/step3')}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {dict.common.back}
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">{stepOf(4, ONBOARDING_TOTAL_STEPS)}</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{s.title}</h1>
          <p className="text-base text-slate-600">{s.intro}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {formError && <FormAlert>{dict.errors[formError]}</FormAlert>}
          {sent && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">{t.sentTitle}</h2>
              <p className="text-sm text-slate-700">{t.sentReplace}</p>
            </div>
          )}

          <FormInput
            label={s.fullName}
            type="text"
            autoComplete="off"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder={s.fullNamePlaceholder}
            error={errorFor('fullName')}
          />

          <FormInput
            label={s.workEmail}
            type="email"
            autoComplete="off"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            helpText={s.workEmailHelp}
            error={errorFor('email')}
          />

          <div className="space-y-1.5">
            <label htmlFor="secretary-mobile" className="block text-sm font-medium text-slate-700">
              {s.mobile}
            </label>
            <div className="flex gap-2">
              <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">
                +880
              </div>
              <input
                id="secretary-mobile"
                type="tel"
                autoComplete="off"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                aria-invalid={Boolean(fieldErrors.mobile)}
                className={`flex-1 min-w-0 px-4 py-2.5 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  fieldErrors.mobile ? 'border-red-300 bg-red-50' : 'border-slate-300'
                }`}
                placeholder="1XXX-XXXXXX"
              />
            </div>
            {fieldErrors.mobile ? (
              <p className="text-xs text-red-600">{errorFor('mobile')}</p>
            ) : (
              <p className="text-xs text-slate-500">{s.mobileHelp}</p>
            )}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">{s.notice}</p>
            </div>
          </div>

          <Button type="submit" loading={saving} fullWidth>
            {s.submit}
          </Button>
        </form>
      </div>
    </OnboardingLayout>
  )
}
