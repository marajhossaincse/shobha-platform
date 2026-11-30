'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep, PASSWORD_REQUIREMENTS } from '@/lib/types/onboarding'
import { ArrowLeft } from 'lucide-react'

export default function SecretaryStep1() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    fullName: '',
    workEmail: '',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
    agreedToTerms: false,
    authorisedToAct: false,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const steps: OnboardingStep[] = [
    {
      number: 1,
      title: 'Create your account',
      subtitle: 'Name, email, mobile, password',
      status: 'active',
    },
    {
      number: 2,
      title: 'Confirm phone and email',
      subtitle: 'Two one-time codes',
      status: 'pending',
    },
    {
      number: 3,
      title: 'Add your company',
      subtitle: 'Name and RJSC number',
      status: 'pending',
    },
    {
      number: 4,
      title: 'Authorisation pack',
      subtitle: '6 documents and your MD',
      status: 'pending',
    },
    {
      number: 5,
      title: 'MD confirms, we verify',
      subtitle: 'SMS link, then our check',
      status: 'pending',
    },
  ]

  const validatePassword = (password: string): string[] => {
    const errors: string[] = []
    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
      errors.push(`At least ${PASSWORD_REQUIREMENTS.minLength} characters`)
    }
    if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
      errors.push('One number')
    }
    if (PASSWORD_REQUIREMENTS.requireCapital && !/[A-Z]/.test(password)) {
      errors.push('One capital letter')
    }
    if (formData.fullName && password.toLowerCase().includes(formData.fullName.toLowerCase())) {
      errors.push('Not your name or email')
    }
    if (formData.workEmail && password.toLowerCase().includes(formData.workEmail.split('@')[0].toLowerCase())) {
      errors.push('Not your name or email')
    }
    return errors
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    // Validation
    const newErrors: Record<string, string> = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    }

    if (!formData.workEmail.trim() || !formData.workEmail.includes('@')) {
      newErrors.workEmail = 'Valid email is required'
    }

    if (!formData.mobileNumber.trim()) {
      newErrors.mobileNumber = 'Mobile number is required'
    }

    const passwordErrors = validatePassword(formData.password)
    if (passwordErrors.length > 0) {
      newErrors.password = passwordErrors.join(', ')
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    if (!formData.agreedToTerms) {
      newErrors.agreedToTerms = 'You must agree to the terms'
    }

    if (!formData.authorisedToAct) {
      newErrors.authorisedToAct = 'You must confirm authorisation'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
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
          Back
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            Step 1 of 5
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Create your Secretary account
          </h1>
          <p className="text-base text-slate-600">
            This is your personal login. You add your company in the next steps.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-3">
              I am joining as
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                className="flex-1 px-4 py-3 border-2 border-blue-600 bg-blue-50 text-blue-700 rounded-lg font-medium text-sm"
              >
                Company Secretary
              </button>
              <button
                type="button"
                onClick={() => router.push('/onboarding/md/step1')}
                className="flex-1 px-4 py-3 border border-slate-300 bg-white text-slate-600 rounded-lg font-medium text-sm hover:bg-slate-50"
              >
                Managing Director · <span className="text-slate-400">later</span>
              </button>
              <button
                type="button"
                className="flex-1 px-4 py-3 border border-slate-300 bg-white text-slate-600 rounded-lg font-medium text-sm hover:bg-slate-50"
              >
                I've been invited · <span className="text-slate-400">later</span>
              </button>
            </div>
          </div>

          {/* Full Name */}
          <FormInput
            label="Full name"
            type="text"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            error={errors.fullName}
            helpText="We match this name with your NID and the board resolution later."
            placeholder="Mazidur Rahman Bishal"
          />

          {/* Email and Mobile */}
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="Work email"
              type="email"
              value={formData.workEmail}
              onChange={(e) => setFormData({ ...formData, workEmail: e.target.value })}
              error={errors.workEmail}
              placeholder="name@yourcompany.com"
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Mobile number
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
                <p className="text-xs text-red-600">{errors.mobileNumber}</p>
              )}
            </div>
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="Password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              error={errors.password}
            />
            <FormInput
              label="Confirm password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              error={errors.confirmPassword}
            />
          </div>

          {/* Password Requirements */}
          <div className="flex flex-wrap gap-3 text-xs text-slate-600">
            <span className={formData.password.length >= 10 ? 'text-green-600' : ''}>
              At least 10 characters
            </span>
            <span className={/\d/.test(formData.password) ? 'text-green-600' : ''}>
              One number
            </span>
            <span className={/[A-Z]/.test(formData.password) ? 'text-green-600' : ''}>
              One capital letter
            </span>
            <span>Not your name or email</span>
          </div>

          {/* Agreement Checkboxes */}
          <div className="bg-slate-50 rounded-lg p-6 space-y-4 border border-slate-200">
            <div className="font-medium text-slate-900 mb-3">Your agreement</div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.agreedToTerms}
                onChange={(e) => setFormData({ ...formData, agreedToTerms: e.target.checked })}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">
                I agree to SHOBHA's{' '}
                <a href="#" className="text-blue-600 hover:underline">
                  Terms
                </a>{' '}
                and{' '}
                <a href="#" className="text-blue-600 hover:underline">
                  Privacy Policy
                </a>
                .
              </span>
            </label>
            {errors.agreedToTerms && (
              <p className="text-xs text-red-600">{errors.agreedToTerms}</p>
            )}

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.authorisedToAct}
                onChange={(e) => setFormData({ ...formData, authorisedToAct: e.target.checked })}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">
                I am authorised to act as Company Secretary and to upload my company's documents.
              </span>
            </label>
            {errors.authorisedToAct && (
              <p className="text-xs text-red-600">{errors.authorisedToAct}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-between pt-4">
            <Button type="submit" loading={loading} fullWidth>
              Continue — send my codes
            </Button>
          </div>

          <div className="text-center text-sm text-slate-600">
            Already have an account?{' '}
            <a href="/auth/login" className="text-blue-600 hover:underline font-semibold">
              Sign in
            </a>
          </div>
        </form>
      </div>
    </OnboardingLayout>
  )
}
