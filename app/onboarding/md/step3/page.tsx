'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep } from '@/lib/types/onboarding'
import { ArrowLeft, Search } from 'lucide-react'

export default function MDStep3() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    companyName: '',
    rjscNumber: '',
    incorporationDate: '',
    companyType: 'private' as 'private' | 'public' | 'listed',
    registeredOfficeAddress: '',
  })

  const steps: OnboardingStep[] = [
    { number: 1, title: 'Create your account', subtitle: 'Done', status: 'completed' },
    { number: 2, title: 'Confirm phone and email', subtitle: 'Done', status: 'completed' },
    { number: 3, title: 'Add your company', subtitle: 'Name and RJSC number', status: 'active' },
    { number: 4, title: 'Secretary details', subtitle: 'Name and contact', status: 'pending' },
    { number: 5, title: 'Invite Secretary', subtitle: 'SMS link to secretary', status: 'pending' },
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sessionStorage.setItem('md_onboarding_step3', JSON.stringify(formData))
    router.push('/onboarding/md/step4')
  }

  return (
    <OnboardingLayout steps={steps} currentStep={3} role="md">
      <div className="bg-white">
        <button onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">Step 3 of 5</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">Add your company</h1>
          <p className="text-base text-slate-600">
            Search for your company or add it using details from the Certificate of Incorporation.
          </p>
        </div>

        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <label className="block text-sm font-medium text-slate-700 mb-3">
              Company name or RJSC registration number
            </label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setShowForm(true)}
                className="w-full pl-12 pr-4 py-3 text-base border-2 border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Search for your company..."
              />
            </div>
            {showForm && (
              <div className="mt-3 text-sm text-blue-700">
                No company found. Add it below.
              </div>
            )}
          </div>

          {showForm && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
                <FormInput
                  label="Company name"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormInput
                    label="RJSC registration number"
                    value={formData.rjscNumber}
                    onChange={(e) => setFormData({ ...formData, rjscNumber: e.target.value })}
                    placeholder="C-123456/2021"
                    required
                  />
                  <FormInput
                    label="Date of incorporation"
                    value={formData.incorporationDate}
                    onChange={(e) => setFormData({ ...formData, incorporationDate: e.target.value })}
                    placeholder="DD/MM/YYYY"
                    required
                  />
                </div>
                <textarea
                  value={formData.registeredOfficeAddress}
                  onChange={(e) => setFormData({ ...formData, registeredOfficeAddress: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Registered office address"
                  rows={2}
                  required
                />
              </div>
              <Button type="submit" fullWidth>
                Continue — add Secretary details
              </Button>
            </form>
          )}
        </div>
      </div>
    </OnboardingLayout>
  )
}
