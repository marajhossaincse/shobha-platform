'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep } from '@/lib/types/onboarding'
import { Check, Clock, Shield, FileCheck } from 'lucide-react'

export default function SecretaryStep5() {
  const router = useRouter()
  const [hoursLeft, setHoursLeft] = useState(23)

  const steps: OnboardingStep[] = [
    { number: 1, title: 'Create your account', subtitle: 'Done', status: 'completed' },
    { number: 2, title: 'Confirm phone and email', subtitle: 'Done', status: 'completed' },
    { number: 3, title: 'Add your company', subtitle: 'Done', status: 'completed' },
    { number: 4, title: 'Authorisation pack', subtitle: 'Done', status: 'completed' },
    { number: 5, title: 'MD confirms, we verify', subtitle: 'SMS link, then our check', status: 'active' },
  ]

  return (
    <OnboardingLayout steps={steps} currentStep={5} role="secretary">
      <div className="bg-white">
        <div className="mb-8">
          <div className="text-sm font-semibold text-green-700 mb-2">
            Submitted · Step 5 of 5
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Waiting for Maraj Hossain to confirm
          </h1>
          <p className="text-base text-slate-600">
            We sent him an SMS with a link. You'll get an SMS and an email as soon as he confirms.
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
              <h3 className="font-semibold text-slate-900 mb-1">Submitted</h3>
              <p className="text-sm text-slate-600">
                Today, 10:42 · Ithoria International Limited · 6 documents
              </p>
            </div>
          </div>

          {/* Step 2: MD confirms */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-amber-100 border-2 border-amber-500 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-700" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">MD confirms</h3>
              <p className="text-sm text-slate-600">
                SMS sent to +880 17XX-XXX X12 · the link works for 7 days
              </p>
            </div>
          </div>

          {/* Step 3: SHOBHA checks */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">SHOBHA checks the papers</h3>
              <p className="text-sm text-slate-600">
                Usually 1–2 working days after the MD confirms
              </p>
            </div>
          </div>

          {/* Step 4: Goes live */}
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <FileCheck className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">Ithoria goes live</h3>
              <p className="text-sm text-slate-600">
                Your company's page opens and you can start
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <button className="text-sm text-slate-600 hover:text-slate-900 font-medium">
            MD hasn't replied?
          </button>
          <button
            disabled={hoursLeft > 0}
            className={`text-sm font-medium ${
              hoursLeft > 0
                ? 'text-slate-400 cursor-not-allowed'
                : 'text-blue-600 hover:underline'
            }`}
          >
            Resend SMS{hoursLeft > 0 ? ` · in ${hoursLeft} h` : ''}
          </button>
          <span className="text-slate-300">·</span>
          <button className="text-sm text-blue-600 hover:underline font-medium">
            Change MD's number
          </button>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-slate-700">
              Nothing about Ithoria is visible to anyone else until it is verified.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-4 pt-6 border-t border-slate-200">
          <button className="text-sm text-blue-600 hover:underline font-semibold">
            Withdraw request
          </button>
          <button className="text-sm text-blue-600 hover:underline font-semibold">
            Contact SHOBHA support
          </button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
