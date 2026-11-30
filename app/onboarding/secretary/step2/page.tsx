'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { OnboardingStep } from '@/lib/types/onboarding'
import { ArrowLeft, Check } from 'lucide-react'

export default function SecretaryStep2() {
  const router = useRouter()
  const [phoneCode, setPhoneCode] = useState(['', '', '', '', '', ''])
  const [emailCode, setEmailCode] = useState(['', '', '', '', '', ''])
  const [phoneConfirmed, setPhoneConfirmed] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [attemptsLeft, setAttemptsLeft] = useState(5)
  const [resendTimer, setResendTimer] = useState(45)
  const phoneInputsRef = useRef<(HTMLInputElement | null)[]>([])
  const emailInputsRef = useRef<(HTMLInputElement | null)[]>([])

  const steps: OnboardingStep[] = [
    { number: 1, title: 'Create your account', subtitle: 'Done', status: 'completed' },
    { number: 2, title: 'Confirm phone and email', subtitle: 'Two one-time codes', status: 'active' },
    { number: 3, title: 'Add your company', subtitle: 'Name and RJSC number', status: 'pending' },
    { number: 4, title: 'Authorisation pack', subtitle: '6 documents and your MD', status: 'pending' },
    { number: 5, title: 'MD confirms, we verify', subtitle: 'SMS link, then our check', status: 'pending' },
  ]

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
        setEmailError('That code didn\'t match. ' + (attemptsLeft - 1) + ' tries left.')
        setAttemptsLeft(attemptsLeft - 1)
      } else {
        setEmailError('')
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
          Back
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            Step 2 of 5
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Confirm your phone and email
          </h1>
          <p className="text-base text-slate-600">
            We sent two 6-digit codes: one by SMS and one by email. Enter both.
          </p>
        </div>

        <div className="space-y-6">
          {/* Phone Code */}
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="font-semibold text-slate-900 mb-1">Code sent by SMS</div>
                <div className="text-sm text-slate-600">
                  to +880 17XX-XXX X45 ·{' '}
                  <button className="text-blue-600 hover:underline font-medium">
                    Change number
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-100 px-3 py-1.5 rounded-full">
                <Check className="w-4 h-4" />
                Phone confirmed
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
                <div className="font-semibold text-slate-900 mb-1">Code sent by email</div>
                <div className="text-sm text-slate-600">
                  to name@yourcompany.com ·{' '}
                  <button className="text-blue-600 hover:underline font-medium">
                    Change email
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-orange-700 bg-orange-100 px-3 py-1.5 rounded-full">
                Waiting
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
                {emailError}
              </div>
            )}

            <div className="text-sm text-slate-600 space-y-1">
              <div>
                Resend code in{' '}
                <span className="font-medium">
                  0:{resendTimer.toString().padStart(2, '0')}
                </span>
                {' · '}
                Not there? Check spam or promotions.
              </div>
            </div>
          </div>

          {/* Security Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                Codes expire in 10 minutes. SHOBHA will never ask you for a code by phone or message.
              </p>
            </div>
          </div>

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={!phoneConfirmed || emailCode.some((d) => !d) || emailCode.join('') !== '482915'}
            fullWidth
          >
            Confirm and continue
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
