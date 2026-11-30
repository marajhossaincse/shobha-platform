'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep } from '@/lib/types/onboarding'
import { ArrowLeft } from 'lucide-react'

export default function MDStep4() {
  const router = useRouter()
  const [secretaryDetails, setSecretaryDetails] = useState({
    fullName: '',
    workEmail: '',
    mobileNumber: '',
  })

  const steps: OnboardingStep[] = [
    { number: 1, title: 'Create your account', subtitle: 'Done', status: 'completed' },
    { number: 2, title: 'Confirm phone and email', subtitle: 'Done', status: 'completed' },
    { number: 3, title: 'Add your company', subtitle: 'Done', status: 'completed' },
    { number: 4, title: 'Secretary details', subtitle: 'Name and contact', status: 'active' },
    { number: 5, title: 'Invite Secretary', subtitle: 'SMS link to secretary', status: 'pending' },
  ]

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
          Back
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">Step 4 of 5</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Who is your Company Secretary?
          </h1>
          <p className="text-base text-slate-600">
            Your Company Secretary will manage compliance documents and board meetings on SHOBHA.
            We'll send them an invitation link by SMS.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <FormInput
            label="Secretary's full name"
            type="text"
            value={secretaryDetails.fullName}
            onChange={(e) => setSecretaryDetails({ ...secretaryDetails, fullName: e.target.value })}
            placeholder="Full name as per official records"
            required
          />

          <FormInput
            label="Secretary's work email"
            type="email"
            value={secretaryDetails.workEmail}
            onChange={(e) => setSecretaryDetails({ ...secretaryDetails, workEmail: e.target.value })}
            placeholder="secretary@yourcompany.com"
            required
          />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Secretary's mobile number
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
              Their personal mobile number for receiving the invitation SMS.
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                The Secretary will need to upload authorisation documents including the board
                resolution, Form XII, and incorporation certificate to complete setup.
              </p>
            </div>
          </div>

          <Button type="submit" fullWidth>
            Continue — review and send invitation
          </Button>
        </form>
      </div>
    </OnboardingLayout>
  )
}
