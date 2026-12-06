'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { ArrowLeft, Check } from 'lucide-react'

export default function MDStep2() {
  const router = useRouter()
  const { dict, format, stepOf } = useI18n()
  const c = dict.onboarding.codes
  const [phoneCode, setPhoneCode] = useState(['', '', '', '', '', ''])
  const [emailCode, setEmailCode] = useState(['', '', '', '', '', ''])
  const [phoneConfirmed, setPhoneConfirmed] = useState(false)
  const phoneInputsRef = useRef<(HTMLInputElement | null)[]>([])
  const emailInputsRef = useRef<(HTMLInputElement | null)[]>([])

  const steps = buildOnboardingSteps('md', 2, dict)

  useEffect(() => {
    const timer = setTimeout(() => setPhoneConfirmed(true), 1000)
    return () => clearTimeout(timer)
  }, [])

  const handleCodeInput = (
    value: string,
    index: number,
    codeArray: string[],
    setCodeArray: (code: string[]) => void,
    inputsRef: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    if (!/^\d*$/.test(value)) return
    const newCode = [...codeArray]
    newCode[index] = value.slice(-1)
    setCodeArray(newCode)
    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleSubmit = () => {
    if (phoneConfirmed && emailCode.every((d) => d)) {
      sessionStorage.setItem('md_onboarding_step2', JSON.stringify({ phoneConfirmed: true, emailConfirmed: true }))
      router.push('/onboarding/md/step3')
    }
  }

  return (
    <OnboardingLayout steps={steps} currentStep={2} role="md">
      <div className="bg-white">
        <button onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          {dict.common.back}
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">{stepOf(2, ONBOARDING_TOTAL_STEPS)}</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{c.title}</h1>
          <p className="text-base text-slate-600">
            {c.intro}
          </p>
        </div>

        <div className="space-y-6">
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="font-semibold text-slate-900 mb-1">{c.smsTitle}</div>
                <div className="text-sm text-slate-600">{format(c.sentTo, { destination: '+880 17XX-XXX X45' })}</div>
              </div>
              {phoneConfirmed && (
                <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-100 px-3 py-1.5 rounded-full">
                  <Check className="w-4 h-4" />
                  {c.phoneConfirmed}
                </div>
              )}
            </div>
            <div className="flex gap-3 justify-center">
              {phoneCode.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { phoneInputsRef.current[index] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleCodeInput(e.target.value, index, phoneCode, setPhoneCode, phoneInputsRef)}
                  className="w-14 h-14 text-center text-2xl font-bold border-2 border-green-400 bg-white rounded-lg"
                  disabled={phoneConfirmed}
                />
              ))}
            </div>
          </div>

          <div className="border-2 border-blue-200 bg-blue-50 rounded-xl p-6">
            <div className="font-semibold text-slate-900 mb-4">{c.emailTitle}</div>
            <div className="flex gap-3 justify-center">
              {emailCode.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { emailInputsRef.current[index] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleCodeInput(e.target.value, index, emailCode, setEmailCode, emailInputsRef)}
                  className="w-14 h-14 text-center text-2xl font-bold border-2 border-blue-300 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ))}
            </div>
          </div>

          <Button onClick={handleSubmit} disabled={!phoneConfirmed || emailCode.some((d) => !d)} fullWidth>
            {c.submit}
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
