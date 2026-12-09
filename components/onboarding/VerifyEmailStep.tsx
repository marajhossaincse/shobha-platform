'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Smartphone } from 'lucide-react'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { resendEmailCodeAction, verifyEmailCodeAction } from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ServiceErrorCode } from '@/lib/server/result'
import type { ValidationCode } from '@/lib/validations/onboarding'

type Role = 'secretary' | 'md'

const CODE_LENGTH = 6
// Matches auth.email.max_frequency in supabase/config.jsonc.
const RESEND_SECONDS = 45

export function VerifyEmailStep({ role, email }: { role: Role; email: string }) {
  const router = useRouter()
  const { dict, format, rich, clock, stepOf } = useI18n()
  const c = dict.onboarding.codes

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''))
  const [codeError, setCodeError] = useState<ValidationCode | null>(null)
  const [formError, setFormError] = useState<ServiceErrorCode | null>(null)
  const [resent, setResent] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS)
  const [verifying, startVerify] = useTransition()
  const [resending, startResend] = useTransition()
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  const steps = buildOnboardingSteps(role, 2, dict)
  const code = digits.join('')
  const complete = code.length === CODE_LENGTH && digits.every((d) => d !== '')

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  const fillFrom = (start: number, text: string) => {
    const incoming = text.replace(/\D/g, '').slice(0, CODE_LENGTH - start).split('')
    if (incoming.length === 0) return
    setDigits((current) => {
      const next = [...current]
      incoming.forEach((d, i) => (next[start + i] = d))
      return next
    })
    setCodeError(null)
    inputs.current[Math.min(start + incoming.length, CODE_LENGTH - 1)]?.focus()
  }

  const handleChange = (index: number, value: string) => {
    if (value === '') {
      setDigits((current) => current.map((d, i) => (i === index ? '' : d)))
      return
    }
    // Typing replaces the digit; autofill or paste may bring several at once.
    fillFrom(index, value.length > 1 ? value : value.slice(-1))
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !e.currentTarget.value && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!complete) {
      setCodeError('codeInvalid')
      return
    }
    setFormError(null)
    startVerify(async () => {
      const result = await verifyEmailCodeAction({ code })
      if (result.ok) {
        router.push(result.data.next)
        return
      }
      if (result.fieldErrors?.code) {
        setCodeError(result.fieldErrors.code)
        setDigits(Array(CODE_LENGTH).fill(''))
        inputs.current[0]?.focus()
      } else {
        setFormError(result.code)
      }
    })
  }

  const handleResend = () => {
    setFormError(null)
    setResent(false)
    startResend(async () => {
      const result = await resendEmailCodeAction()
      if (result.ok) {
        setResent(true)
        setCodeError(null)
        setSecondsLeft(RESEND_SECONDS)
      } else {
        setFormError(result.code)
      }
    })
  }

  return (
    <OnboardingLayout steps={steps} currentStep={2} role={role}>
      <div className="bg-white">
        <Link
          href={`/onboarding/${role}/step1`}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {dict.common.back}
        </Link>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            {stepOf(2, ONBOARDING_TOTAL_STEPS)}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{c.title}</h1>
          <p className="text-base text-slate-600">{c.intro}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {formError && (
            <FormAlert>
              {dict.errors[formError]}
              {formError === 'expired' && (
                <>
                  {' '}
                  <Link href={`/onboarding/${role}/step1`} className="font-semibold underline">
                    {c.startAgain}
                  </Link>
                </>
              )}
            </FormAlert>
          )}
          {resent && <FormAlert tone="success">{c.resent}</FormAlert>}

          <div
            className={`border-2 rounded-xl p-6 ${
              codeError ? 'border-red-300 bg-red-50' : 'border-blue-200 bg-blue-50'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="font-semibold text-slate-900 mb-1">{c.emailTitle}</div>
                <div className="text-sm text-slate-600">
                  {format(c.sentTo, { destination: email })} ·{' '}
                  <Link
                    href={`/onboarding/${role}/step1`}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {c.changeEmail}
                  </Link>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-orange-700 bg-orange-100 px-3 py-1.5 rounded-full">
                {c.waiting}
              </div>
            </div>

            <fieldset className="flex gap-3 justify-center mb-4">
              <legend className="sr-only">{c.emailTitle}</legend>
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputs.current[index] = el
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  aria-label={`${index + 1}`}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={(e) => {
                    e.preventDefault()
                    fillFrom(index, e.clipboardData.getData('text'))
                  }}
                  aria-invalid={Boolean(codeError)}
                  className={`w-14 h-14 text-center text-2xl font-bold border-2 rounded-lg bg-white focus:outline-none focus:ring-2 ${
                    codeError
                      ? 'border-red-400 focus:ring-red-500'
                      : 'border-blue-300 focus:ring-blue-500'
                  }`}
                />
              ))}
            </fieldset>

            {codeError && (
              <p role="alert" className="text-sm text-red-700 font-semibold mb-3">
                {dict.validation[codeError]}
              </p>
            )}

            <div className="text-sm text-slate-600">
              {secondsLeft > 0 ? (
                rich(c.resendIn, {
                  time: <span className="font-medium">{clock(0, secondsLeft)}</span>,
                })
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-blue-600 hover:underline font-medium disabled:opacity-50"
                >
                  {c.resend}
                </button>
              )}
              {' · '}
              {c.checkSpam}
            </div>
          </div>

          <div className="border border-slate-200 bg-slate-50 rounded-xl p-6 flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-900 mb-1">{c.phoneLaterTitle}</div>
              <p className="text-sm text-slate-600">{c.phoneLater}</p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">{c.notice}</p>
            </div>
          </div>

          <Button type="submit" loading={verifying} disabled={!complete} fullWidth>
            {c.submit}
          </Button>
        </form>
      </div>
    </OnboardingLayout>
  )
}
