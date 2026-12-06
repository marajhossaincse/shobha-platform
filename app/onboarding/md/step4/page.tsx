'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { ArrowLeft } from 'lucide-react'

export default function MDStep4() {
  const router = useRouter()
  const { dict, stepOf } = useI18n()
  const s = dict.onboarding.secretaryDetails
  const [secretaryDetails, setSecretaryDetails] = useState({
    fullName: '',
    workEmail: '',
    mobileNumber: '',
  })

  const steps = buildOnboardingSteps('md', 4, dict)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sessionStorage.setItem('md_onboarding_step4', JSON.stringify(secretaryDetails))
    router.push('/onboarding/md/step5')
  }

  return (
    <OnboardingLayout steps={steps} currentStep={4} role="md">
      <div className="bg-white">
        <button onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          {dict.common.back}
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">{stepOf(4, ONBOARDING_TOTAL_STEPS)}</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            {s.title}
          </h1>
          <p className="text-base text-slate-600">
            {s.intro}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <FormInput
            label={s.fullName}
            type="text"
            value={secretaryDetails.fullName}
            onChange={(e) => setSecretaryDetails({ ...secretaryDetails, fullName: e.target.value })}
            placeholder={s.fullNamePlaceholder}
            required
          />

          <FormInput
            label={s.workEmail}
            type="email"
            value={secretaryDetails.workEmail}
            onChange={(e) => setSecretaryDetails({ ...secretaryDetails, workEmail: e.target.value })}
            placeholder="secretary@yourcompany.com"
            required
          />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              {s.mobile}
            </label>
            <div className="flex gap-2">
              <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">
                +880
              </div>
              <input
                type="tel"
                value={secretaryDetails.mobileNumber}
                onChange={(e) => setSecretaryDetails({ ...secretaryDetails, mobileNumber: e.target.value })}
                className="flex-1 px-4 py-2.5 text-base border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="1XXX-XXXXXX"
                required
              />
            </div>
            <p className="text-xs text-slate-500">
              {s.mobileHelp}
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                {s.notice}
              </p>
            </div>
          </div>

          <Button type="submit" fullWidth>
            {s.submit}
          </Button>
        </form>
      </div>
    </OnboardingLayout>
  )
}
