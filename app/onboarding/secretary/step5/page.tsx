'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { Check, Clock, Shield, FileCheck } from 'lucide-react'

export default function SecretaryStep5() {
  const router = useRouter()
  const { dict, format, clock, stepOf } = useI18n()
  const w = dict.onboarding.secretaryWaiting
  const [hoursLeft, setHoursLeft] = useState(23)

  // Demo values until this page reads the submitted request.
  const mdName = 'Maraj Hossain'
  const companyName = 'Ithoria International Limited'
  const companyShortName = 'Ithoria'
  const mdPhone = '+880 17XX-XXX X12'

  const steps = buildOnboardingSteps('secretary', 5, dict)

  return (
    <OnboardingLayout steps={steps} currentStep={5} role="secretary">
      <div className="bg-white">
        <div className="mb-8">
          <div className="text-sm font-semibold text-green-700 mb-2">
            {format(w.eyebrow, { step: stepOf(5, ONBOARDING_TOTAL_STEPS) })}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            {format(w.title, { name: mdName })}
          </h1>
          <p className="text-base text-slate-600">
            {w.intro}
          </p>
        </div>

        {/* Progress Timeline */}
        <div className="space-y-6 mb-8">
          {/* Step 1: Submitted */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <Check className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">{w.submitted}</h3>
              <p className="text-sm text-slate-600">
                {format(w.submittedDetail, { time: clock(10, 42), company: companyName, count: 6 })}
              </p>
            </div>
          </div>

          {/* Step 2: MD confirms */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-amber-100 border-2 border-amber-500 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-700" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">{w.mdConfirms}</h3>
              <p className="text-sm text-slate-600">
                {format(w.mdConfirmsDetail, { phone: mdPhone })}
              </p>
            </div>
          </div>

          {/* Step 3: SHOBHA checks */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">{w.shobhaChecks}</h3>
              <p className="text-sm text-slate-600">
                {w.shobhaChecksDetail}
              </p>
            </div>
          </div>

          {/* Step 4: Goes live */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <FileCheck className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">{format(w.goesLive, { company: companyShortName })}</h3>
              <p className="text-sm text-slate-600">
                {w.goesLiveDetail}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <button className="text-sm text-slate-600 hover:text-slate-900 font-medium">
            {w.noReply}
          </button>
          <button
            disabled={hoursLeft > 0}
            className={`text-sm font-medium ${
              hoursLeft > 0
                ? 'text-slate-400 cursor-not-allowed'
                : 'text-blue-600 hover:underline'
            }`}
          >
            {hoursLeft > 0 ? format(w.resendIn, { hours: hoursLeft }) : w.resendSms}
          </button>
          <span className="text-slate-300">·</span>
          <button className="text-sm text-blue-600 hover:underline font-medium">
            {w.changeNumber}
          </button>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-slate-700">
              {format(w.notice, { company: companyShortName })}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-4 pt-6 border-t border-slate-200">
          <button className="text-sm text-blue-600 hover:underline font-semibold">
            {w.withdraw}
          </button>
          <button className="text-sm text-blue-600 hover:underline font-semibold">
            {dict.common.contactSupport}
          </button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
