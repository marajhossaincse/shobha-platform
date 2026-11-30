'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep } from '@/lib/types/onboarding'
import { ArrowLeft, Search } from 'lucide-react'

export default function SecretaryStep3() {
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
    { number: 4, title: 'Authorisation pack', subtitle: '6 documents and your MD', status: 'pending' },
    { number: 5, title: 'MD confirms, we verify', subtitle: 'SMS link, then our check', status: 'pending' },
  ]

  const handleSearch = () => {
    // Simulate search - no results found
    if (searchQuery.trim()) {
      setShowForm(true)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    sessionStorage.setItem('secretary_onboarding_step3', JSON.stringify(formData))
    router.push('/onboarding/secretary/step4')
  }

  return (
    <OnboardingLayout steps={steps} currentStep={3} role="secretary">
      <div className="bg-white">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            Step 3 of 5
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Add your company
          </h1>
          <p className="text-base text-slate-600">
            First check whether your company is already on SHOBHA. If it isn't, add it using the
            details on its Certificate of Incorporation.
          </p>
        </div>

        <div className="space-y-6">
          {/* Search Field */}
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
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-12 pr-4 py-3 text-base border-2 border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Search for your company..."
              />
            </div>
            {showForm && searchQuery && (
              <div className="mt-3 text-sm text-blue-700">
                No company matching "{searchQuery}" is on SHOBHA yet. Add it below.
              </div>
            )}
          </div>

          {/* Company Details Form */}
          {showForm && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <h2 className="font-semibold text-slate-900 mb-4">Company details</h2>

                <div className="space-y-4">
                  <FormInput
                    label="Company name, exactly as on the certificate"
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="Ithoria International Limited"
                    required
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormInput
                      label="RJSC registration number"
                      type="text"
                      value={formData.rjscNumber}
                      onChange={(e) => setFormData({ ...formData, rjscNumber: e.target.value })}
                      placeholder="C-123456/2021"
                      helpText="For example C-123456/2021"
                      required
                    />
                    <FormInput
                      label="Date of incorporation"
                      type="text"
                      value={formData.incorporationDate}
                      onChange={(e) => setFormData({ ...formData, incorporationDate: e.target.value })}
                      placeholder="DD/MM/YYYY"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">
                      Type of company
                    </label>
                    <div className="flex gap-3">
                      <label className="flex-1">
                        <input
                          type="radio"
                          name="companyType"
                          value="private"
                          checked={formData.companyType === 'private'}
                          onChange={(e) => setFormData({ ...formData, companyType: e.target.value as any })}
                          className="sr-only peer"
                        />
                        <div className="px-4 py-3 border-2 border-slate-300 rounded-lg text-center cursor-pointer peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:text-blue-700 font-medium text-sm hover:bg-slate-50">
                          Private limited
                        </div>
                      </label>
                      <label className="flex-1">
                        <input
                          type="radio"
                          name="companyType"
                          value="public"
                          checked={formData.companyType === 'public'}
                          onChange={(e) => setFormData({ ...formData, companyType: e.target.value as any })}
                          className="sr-only peer"
                        />
                        <div className="px-4 py-3 border-2 border-slate-300 rounded-lg text-center cursor-pointer peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:text-blue-700 font-medium text-sm hover:bg-slate-50">
                          Public limited, not listed
                        </div>
                      </label>
                      <label className="flex-1">
                        <input
                          type="radio"
                          name="companyType"
                          value="listed"
                          checked={formData.companyType === 'listed'}
                          onChange={(e) => setFormData({ ...formData, companyType: e.target.value as any })}
                          className="sr-only peer"
                        />
                        <div className="px-4 py-3 border-2 border-slate-300 rounded-lg text-center cursor-pointer peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:text-blue-700 font-medium text-sm hover:bg-slate-50">
                          Listed company · <span className="text-slate-400">later</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Registered office address
                    </label>
                    <textarea
                      value={formData.registeredOfficeAddress}
                      onChange={(e) => setFormData({ ...formData, registeredOfficeAddress: e.target.value })}
                      className="w-full px-4 py-2.5 text-base border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      rows={2}
                      placeholder="Level 8, Plot 15, Road 11, Banani C/A, Dhaka-1213"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Info Boxes */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-700">
                    We check these details against the Certificate of Incorporation you upload next.
                    Nothing about this company is visible to anyone else until it is verified.
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full border-2 border-amber-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-700">
                    If your company is already on SHOBHA, it appears in the search above. A company
                    can't be added twice: ask its Secretary or MD to invite you instead.
                  </p>
                </div>
              </div>

              <Button type="submit" fullWidth>
                Continue — upload documents
              </Button>
            </form>
          )}

          {!showForm && (
            <Button onClick={handleSearch} disabled={!searchQuery.trim()} fullWidth>
              Search
            </Button>
          )}
        </div>
      </div>
    </OnboardingLayout>
  )
}
