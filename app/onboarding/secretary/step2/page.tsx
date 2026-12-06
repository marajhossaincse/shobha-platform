'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { ArrowLeft, Check } from 'lucide-react'

export default function SecretaryStep2() {
  const router = useRouter()
  const { dict, format, rich, clock, stepOf } = useI18n()
  const c = dict.onboarding.codes
  const [phoneCode, setPhoneCode] = useState(['', '', '', '', '', ''])
  const [emailCode, setEmailCode] = useState(['', '', '', '', '', ''])
  const [phoneConfirmed, setPhoneConfirmed] = useState(false)
  // Store the fact, not the sentence, so the message follows the language.
  const [emailError, setEmailError] = useState(false)
  const [attemptsLeft, setAttemptsLeft] = useState(5)
  const [resendTimer, setResendTimer] = useState(45)
  const phoneInputsRef = useRef<(HTMLInputElement | null)[]>([])
  const emailInputsRef = useRef<(HTMLInputElement | null)[]>([])

  const steps = buildOnboardingSteps('secretary', 2, dict)

  useEffect(() => {
    // Simulate auto-confirmation of phone
    const timer = setTimeout(() => {
      setPhoneConfirmed(true)
    }, 1000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    // Countdown timer for resend
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendTimer])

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

    // Auto-focus next input
    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus()
    }

    // Check email code when complete
    if (codeArray === emailCode && newCode.every((digit) => digit !== '')) {
      const fullCode = newCode.join('')
      if (fullCode !== '482915') {
        setEmailError(true)
        setAttemptsLeft(attemptsLeft - 1)
      } else {
        setEmailError(false)
      }
    }
  }

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number,
    inputsRef: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    if (e.key === 'Backspace' && index > 0 && !e.currentTarget.value) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  const handleSubmit = () => {
    const emailCodeFull = emailCode.join('')
    if (emailCodeFull === '482915' && phoneConfirmed) {
      sessionStorage.setItem('secretary_onboarding_step2', JSON.stringify({
        phoneCode: phoneCode.join(''),
        emailCode: emailCodeFull,
        phoneConfirmed: true,
        emailConfirmed: true,
      }))
      router.push('/onboarding/secretary/step3')
    }
  }

  return (
    <OnboardingLayout steps={steps} currentStep={2} role="secretary">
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
            {stepOf(2, ONBOARDING_TOTAL_STEPS)}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            {c.title}
          </h1>
          <p className="text-base text-slate-600">
            {c.intro}
          </p>
        </div>

        <div className="space-y-6">
          {/* Phone Code */}
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="font-semibold text-slate-900 mb-1">{c.smsTitle}</div>
                <div className="text-sm text-slate-600">
                  {format(c.sentTo, { destination: '+880 17XX-XXX X45' })} ·{' '}
                  <button className="text-blue-600 hover:underline font-medium">
                    {c.changeNumber}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-100 px-3 py-1.5 rounded-full">
                <Check className="w-4 h-4" />
                {c.phoneConfirmed}
              </div>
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
                  onChange={(e) =>
                    handleCodeInput(e.target.value, index, phoneCode, setPhoneCode, phoneInputsRef)
                  }
                  onKeyDown={(e) => handleKeyDown(e, index, phoneInputsRef)}
                  className="w-14 h-14 text-center text-2xl font-bold border-2 border-green-400 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  disabled={phoneConfirmed}
                />
              ))}
            </div>
          </div>

          {/* Email Code */}
          <div className={`border-2 rounded-xl p-6 ${emailError ? 'border-red-300 bg-red-50' : 'border-blue-200 bg-blue-50'}`}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="font-semibold text-slate-900 mb-1">{c.emailTitle}</div>
                <div className="text-sm text-slate-600">
                  {format(c.sentTo, { destination: 'name@yourcompany.com' })} ·{' '}
                  <button className="text-blue-600 hover:underline font-medium">
                    {c.changeEmail}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-orange-700 bg-orange-100 px-3 py-1.5 rounded-full">
                {c.waiting}
              </div>
            </div>

            <div className="flex gap-3 justify-center mb-4">
              {emailCode.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { emailInputsRef.current[index] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) =>
                    handleCodeInput(e.target.value, index, emailCode, setEmailCode, emailInputsRef)
                  }
                  onKeyDown={(e) => handleKeyDown(e, index, emailInputsRef)}
                  className={`w-14 h-14 text-center text-2xl font-bold border-2 rounded-lg focus:outline-none focus:ring-2 ${
                    emailError
                      ? 'border-red-400 bg-white focus:ring-red-500'
                      : 'border-blue-300 bg-white focus:ring-blue-500'
                  }`}
                />
              ))}
            </div>

            {emailError && (
              <div className="text-sm text-red-700 font-semibold mb-3">
                {format(c.mismatch, { count: attemptsLeft })}
              </div>
            )}

            <div className="text-sm text-slate-600 space-y-1">
              <div>
                {rich(c.resendIn, {
                  time: <span className="font-medium">{clock(0, resendTimer)}</span>,
                })}
                {' · '}
                {c.checkSpam}
              </div>
            </div>
          </div>

          {/* Security Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                {c.notice}
              </p>
            </div>
          </div>

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={!phoneConfirmed || emailCode.some((d) => !d) || emailCode.join('') !== '482915'}
            fullWidth
          >
            {c.submit}
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
