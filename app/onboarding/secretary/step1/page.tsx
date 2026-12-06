'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import {
  passwordRuleText,
  passwordRulesText,
  type AccountErrorKey,
  type PasswordRuleKey,
} from '@/components/onboarding/accountValidation'
import { PASSWORD_REQUIREMENTS } from '@/lib/types/onboarding'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { ArrowLeft } from 'lucide-react'

type Field =
  | 'fullName'
  | 'workEmail'
  | 'mobileNumber'
  | 'confirmPassword'
  | 'agreedToTerms'
  | 'authorisedToAct'

export default function SecretaryStep1() {
  const router = useRouter()
  const i18n = useI18n()
  const { dict, rich, stepOf } = i18n
  const a = dict.onboarding.account

  const [formData, setFormData] = useState({
    fullName: '',
    workEmail: '',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
    agreedToTerms: false,
    authorisedToAct: false,
  })

  const [errors, setErrors] = useState<Partial<Record<Field, AccountErrorKey>>>({})
  const [passwordErrors, setPasswordErrors] = useState<PasswordRuleKey[]>([])
  const [loading, setLoading] = useState(false)

  const steps = buildOnboardingSteps('secretary', 1, dict)
  const errorText = (field: Field) => (errors[field] ? a.errors[errors[field]] : undefined)

  const validatePassword = (password: string): PasswordRuleKey[] => {
    const failed = new Set<PasswordRuleKey>()
    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
      failed.add('minLength')
    }
    if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
      failed.add('number')
    }
    if (PASSWORD_REQUIREMENTS.requireCapital && !/[A-Z]/.test(password)) {
      failed.add('capital')
    }
    if (formData.fullName && password.toLowerCase().includes(formData.fullName.toLowerCase())) {
      failed.add('notNameOrEmail')
    }
    if (formData.workEmail && password.toLowerCase().includes(formData.workEmail.split('@')[0].toLowerCase())) {
      failed.add('notNameOrEmail')
    }
    return [...failed]
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setPasswordErrors([])

    // Validation
    const newErrors: Partial<Record<Field, AccountErrorKey>> = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'fullNameRequired'
    }

    if (!formData.workEmail.trim() || !formData.workEmail.includes('@')) {
      newErrors.workEmail = 'emailInvalid'
    }

    if (!formData.mobileNumber.trim()) {
      newErrors.mobileNumber = 'mobileRequired'
    }

    const failedRules = validatePassword(formData.password)

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'passwordsMismatch'
    }

    if (!formData.agreedToTerms) {
      newErrors.agreedToTerms = 'termsRequired'
    }

    if (!formData.authorisedToAct) {
      newErrors.authorisedToAct = 'authorisationRequired'
    }

    if (Object.keys(newErrors).length > 0 || failedRules.length > 0) {
      setErrors(newErrors)
      setPasswordErrors(failedRules)
      return
    }

    setLoading(true)

    // Store in sessionStorage and proceed to step 2
    sessionStorage.setItem('secretary_onboarding_step1', JSON.stringify(formData))

    // Simulate API call
    setTimeout(() => {
      router.push('/onboarding/secretary/step2')
    }, 500)
  }

  return (
    <OnboardingLayout
      steps={steps}
      currentStep={1}
      role="secretary"
    >
      <div className="bg-white">
        <button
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
            {a.secretaryTitle}
          </h1>
          <p className="text-base text-slate-600">
            {a.intro}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-3">
              {a.joiningAs}
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                className="flex-1 px-4 py-3 border-2 border-blue-600 bg-blue-50 text-blue-700 rounded-lg font-medium text-sm"
              >
                {dict.roles.secretary}
              </button>
              <button
                type="button"
                onClick={() => router.push('/onboarding/md/step1')}
                className="flex-1 px-4 py-3 border border-slate-300 bg-white text-slate-600 rounded-lg font-medium text-sm hover:bg-slate-50"
              >
                {dict.roles.md} · <span className="text-slate-400">{dict.common.later}</span>
              </button>
              <button
                type="button"
                className="flex-1 px-4 py-3 border border-slate-300 bg-white text-slate-600 rounded-lg font-medium text-sm hover:bg-slate-50"
              >
                {a.invited} · <span className="text-slate-400">{dict.common.later}</span>
              </button>
            </div>
          </div>

          {/* Full Name */}
          <FormInput
            label={a.fullName}
            type="text"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            error={errorText('fullName')}
            helpText={a.fullNameHelp}
            placeholder="Mazidur Rahman Bishal"
          />

          {/* Email and Mobile */}
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label={a.workEmail}
              type="email"
              value={formData.workEmail}
              onChange={(e) => setFormData({ ...formData, workEmail: e.target.value })}
              error={errorText('workEmail')}
              placeholder="name@yourcompany.com"
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                {a.mobileNumber}
              </label>
              <div className="flex gap-2">
                <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">
                  +880
                </div>
                <input
                  type="tel"
                  value={formData.mobileNumber}
                  onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                  className="flex-1 px-4 py-2.5 text-base border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="1XXX-XXXXXX"
                />
              </div>
              {errors.mobileNumber && (
                <p className="text-xs text-red-600">{errorText('mobileNumber')}</p>
              )}
            </div>
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label={a.password}
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              error={passwordErrors.length > 0 ? passwordRulesText(i18n, passwordErrors) : undefined}
            />
            <FormInput
              label={a.confirmPassword}
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              error={errorText('confirmPassword')}
            />
          </div>

          {/* Password Requirements */}
          <div className="flex flex-wrap gap-3 text-xs text-slate-600">
            <span className={formData.password.length >= PASSWORD_REQUIREMENTS.minLength ? 'text-green-600' : ''}>
              {passwordRuleText(i18n, 'minLength')}
            </span>
            <span className={/\d/.test(formData.password) ? 'text-green-600' : ''}>
              {passwordRuleText(i18n, 'number')}
            </span>
            <span className={/[A-Z]/.test(formData.password) ? 'text-green-600' : ''}>
              {passwordRuleText(i18n, 'capital')}
            </span>
            <span>{passwordRuleText(i18n, 'notNameOrEmail')}</span>
          </div>

          {/* Agreement Checkboxes */}
          <div className="bg-slate-50 rounded-lg p-6 space-y-4 border border-slate-200">
            <div className="font-medium text-slate-900 mb-3">{a.agreementTitle}</div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.agreedToTerms}
                onChange={(e) => setFormData({ ...formData, agreedToTerms: e.target.checked })}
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
            {errors.agreedToTerms && (
              <p className="text-xs text-red-600">{errorText('agreedToTerms')}</p>
            )}

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.authorisedToAct}
                onChange={(e) => setFormData({ ...formData, authorisedToAct: e.target.checked })}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">
                {a.authorised}
              </span>
            </label>
            {errors.authorisedToAct && (
              <p className="text-xs text-red-600">{errorText('authorisedToAct')}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-between pt-4">
            <Button type="submit" loading={loading} fullWidth>
              {a.submit}
            </Button>
          </div>

          <div className="text-center text-sm text-slate-600">
            {dict.common.alreadyHaveAccount}{' '}
            <a href="/auth/login" className="text-blue-600 hover:underline font-semibold">
              {dict.common.signIn}
            </a>
          </div>
        </form>
      </div>
    </OnboardingLayout>
  )
}
