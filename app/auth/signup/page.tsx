'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { signupAction } from '../actions/signup'
import { AuthError, AuthShell } from '@/components/auth/AuthShell'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ErrorLike } from '@/lib/i18n/translator'

export default function SignupPage() {
  const router = useRouter()
  const { dict, error: errorText } = useI18n()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ErrorLike>(null)
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    companyName: '',
    registrationNumber: '',
  })

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // 1. Create user and company via server action (uses service role key)
      const result = await signupAction(formData)

      if (!result.success) {
        throw Object.assign(new Error(result.error), { code: result.code })
      }

      // 2. Sign in the newly created user
      const supabase = createClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      if (signInError) throw signInError

      // 3. Redirect to MD dashboard
      router.push('/md')
      router.refresh()
    } catch (err: any) {
      setError({ code: err?.code, message: err?.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title={dict.auth.signup.title} subtitle={dict.auth.signup.subtitle}>
      <form onSubmit={handleSignup} className="space-y-6">
        <FormInput
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          label={dict.auth.fullName}
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          placeholder={dict.auth.fullNamePlaceholder}
        />

        <FormInput
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          label={dict.auth.email}
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder={dict.auth.emailPlaceholder}
        />

        <FormInput
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          label={dict.auth.password}
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          placeholder={dict.auth.minPasswordPlaceholder}
        />

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-semibold text-slate-900">{dict.auth.signup.companySection}</h2>

          <FormInput
            id="companyName"
            name="companyName"
            type="text"
            required
            label={dict.auth.signup.companyName}
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            placeholder={dict.auth.signup.companyNamePlaceholder}
          />

          <FormInput
            id="registrationNumber"
            name="registrationNumber"
            type="text"
            required
            label={dict.auth.signup.registrationNumber}
            value={formData.registrationNumber}
            onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
            placeholder="C-000000"
          />
        </div>

        {error && <AuthError>{errorText(error, dict.auth.signup.failed)}</AuthError>}

        <Button type="submit" loading={loading} fullWidth>
          {loading ? dict.auth.signup.submitting : dict.auth.signup.submit}
        </Button>

        <p className="text-center text-sm text-slate-600">
          {dict.common.alreadyHaveAccount}{' '}
          <a href="/auth/login" className="text-blue-600 hover:underline font-semibold">
            {dict.common.signIn}
          </a>
        </p>
      </form>
    </AuthShell>
  )
}
