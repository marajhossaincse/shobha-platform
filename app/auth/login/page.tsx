'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AuthError, AuthShell } from '@/components/auth/AuthShell'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ErrorLike } from '@/lib/i18n/translator'

export default function LoginPage() {
  const router = useRouter()
  const { dict, error: errorText } = useI18n()
  const [loading, setLoading] = useState(false)
  // Keep the code and message, not translated text, so the message follows
  // the current language.
  const [error, setError] = useState<ErrorLike>(null)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()

      const { error: authError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      if (authError) throw authError

      // /dashboard sends them to their dashboard or their onboarding step.
      router.push('/dashboard')
    } catch (err) {
      setError(err as ErrorLike)
      setLoading(false)
    }
  }

  return (
    <AuthShell title={dict.auth.login.title} subtitle={dict.auth.tagline}>
      <form onSubmit={handleLogin} className="space-y-6">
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
          autoComplete="current-password"
          required
          label={dict.auth.password}
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          placeholder={dict.auth.login.passwordPlaceholder}
        />

        {error && <AuthError>{errorText(error, dict.auth.login.failed)}</AuthError>}

        <Button type="submit" loading={loading} fullWidth>
          {loading ? dict.auth.login.submitting : dict.common.signIn}
        </Button>

        <p className="text-center text-sm text-slate-600">
          {dict.auth.login.noAccount}{' '}
          <Link href="/onboarding" className="text-blue-600 hover:underline font-semibold">
            {dict.auth.login.createAccount}
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
