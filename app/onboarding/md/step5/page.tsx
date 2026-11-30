'use client'

import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep } from '@/lib/types/onboarding'
import { Check, Clock, Shield, FileCheck } from 'lucide-react'

export default function MDStep5() {
  const router = useRouter()

  const steps: OnboardingStep[] = [
    { number: 1, title: 'Create your account', subtitle: 'Done', status: 'completed' },
    { number: 2, title: 'Confirm phone and email', subtitle: 'Done', status: 'completed' },
    { number: 3, title: 'Add your company', subtitle: 'Done', status: 'completed' },
    { number: 4, title: 'Secretary details', subtitle: 'Done', status: 'completed' },
    { number: 5, title: 'Invite Secretary', subtitle: 'SMS link to secretary', status: 'active' },
  ]

  return (
    <OnboardingLayout steps={steps} currentStep={5} role="md">
      <div className="bg-white">
        <div className="mb-8">
          <div className="text-sm font-semibold text-green-700 mb-2">
            Invitation sent · Step 5 of 5
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Waiting for Secretary to complete setup
          </h1>
          <p className="text-base text-slate-600">
            We sent an SMS invitation with a link. You'll receive a notification when they complete
            the authorisation process.
          </p>
        </div>

        {/* Progress Timeline */}
        <div className="space-y-6 mb-8">
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <Check className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">Company created</h3>
              <p className="text-sm text-slate-600">
                Today, 11:30 · Your company profile is ready
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-amber-100 border-2 border-amber-500 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-700" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">Secretary accepts invitation</h3>
              <p className="text-sm text-slate-600">
                SMS sent to +880 17XX-XXX Y89 · Link active for 7 days
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">Secretary uploads documents</h3>
              <p className="text-sm text-slate-600">
                Board resolution, Form XII, certificates, and ID verification
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <Check className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">You confirm the Secretary</h3>
              <p className="text-sm text-slate-600">
                We'll send you an SMS link to approve the Secretary
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-slate-100 border-2 border-slate-300 rounded-full flex items-center justify-center">
              <FileCheck className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">Company goes live</h3>
              <p className="text-sm text-slate-600">
                After SHOBHA verification (1–2 working days)
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <button className="text-sm text-blue-600 hover:underline font-medium">
            Resend invitation SMS
          </button>
          <span className="text-slate-300">·</span>
          <button className="text-sm text-blue-600 hover:underline font-medium">
            Change Secretary details
          </button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-slate-700">
              Your company will not be visible to anyone else until all documents are verified.
            </p>
          </div>
        </div>

        <div className="flex gap-4 pt-6 border-t border-slate-200">
          <button className="text-sm text-blue-600 hover:underline font-semibold">
            Go to dashboard
          </button>
          <button className="text-sm text-blue-600 hover:underline font-semibold">
            Contact SHOBHA support
          </button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
