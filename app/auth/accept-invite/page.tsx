'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { acceptInvitationAction } from '../actions/accept-invitation'
import { AuthError, AuthShell, AuthSpinner } from '@/components/auth/AuthShell'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ErrorLike } from '@/lib/i18n/translator'

const MIN_PASSWORD_LENGTH = 6

// Errors are kept as a dictionary key or a server code/message, never as
// translated text, so they follow the current language.
type InviteError =
  | { key: 'invalidLink' | 'invalidOrExpired' | 'passwordsMismatch' | 'passwordTooShort' }
  | { key?: undefined; code?: string | null; message?: string | null }

function AcceptInviteContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const { dict, format, rich, error: serverErrorText } = useI18n()
  const t = dict.auth.invite

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<InviteError | null>(null)
  const [invitation, setInvitation] = useState<any>(null)
  const [formData, setFormData] = useState({
    fullName: '',
    password: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!token) {
      setError({ key: 'invalidLink' })
      setLoading(false)
      return
    }

    // Verify invitation token
    const verifyToken = async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('invitations')
        .select('*, companies(name)')
        .eq('token', token)
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .single()

      if (error || !data) {
        setError({ key: 'invalidOrExpired' })
      } else {
        setInvitation(data)
      }
      setLoading(false)
    }

    verifyToken()
  }, [token])

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (formData.password !== formData.confirmPassword) {
      setError({ key: 'passwordsMismatch' })
      return
    }

    if (formData.password.length < MIN_PASSWORD_LENGTH) {
      setError({ key: 'passwordTooShort' })
      return
    }

    setSubmitting(true)

    try {
      const result = await acceptInvitationAction({
        token: token!,
        fullName: formData.fullName,
        password: formData.password,
      })

      if (!result.success) {
        throw Object.assign(new Error(result.error), { code: result.code })
      }

      // Sign in the newly created user
      const supabase = createClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: invitation.email,
        password: formData.password,
      })

      if (signInError) throw signInError

      // Redirect to secretary dashboard
      router.push('/secretary')
      router.refresh()
    } catch (err: any) {
      setError({ code: err?.code, message: err?.message })
      setSubmitting(false)
    }
  }

  const errorText = (value: InviteError | null): string => {
    if (!value) return ''
    switch (value.key) {
      case 'invalidLink':
        return t.invalidLink
      case 'invalidOrExpired':
        return t.invalidOrExpired
      case 'passwordsMismatch':
        return t.passwordsMismatch
      case 'passwordTooShort':
        return format(t.passwordTooShort, { count: MIN_PASSWORD_LENGTH })
      default:
        return serverErrorText(value as ErrorLike, t.failed)
    }
  }

  if (loading) {
    return (
      <AuthShell>
        <AuthSpinner label={t.verifying} />
      </AuthShell>
    )
  }

  if (error && !invitation) {
    return (
      <AuthShell title={t.invalidTitle}>
        <AuthError>{errorText(error)}</AuthError>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={t.title}
      subtitle={rich(t.invitedTo, {
        company: <strong className="text-slate-900">{invitation?.companies?.name}</strong>,
      })}
    >
      <form onSubmit={handleAccept} className="space-y-6">
        <FormInput
          id="email"
          type="email"
          label={dict.auth.email}
          value={invitation?.email || ''}
          disabled
          className="bg-slate-100 text-slate-600 hover:border-slate-300"
        />

        <FormInput
          id="fullName"
          type="text"
          autoComplete="name"
          required
          label={dict.auth.fullName}
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          placeholder={dict.auth.fullNamePlaceholder}
        />

        <FormInput
          id="password"
          type="password"
          autoComplete="new-password"
          required
          label={dict.auth.password}
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          placeholder={dict.auth.minPasswordPlaceholder}
        />

        <FormInput
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          label={t.confirmPassword}
          value={formData.confirmPassword}
          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
          placeholder={t.confirmPasswordPlaceholder}
        />

        {error && <AuthError>{errorText(error)}</AuthError>}

        <Button type="submit" loading={submitting} fullWidth>
          {submitting ? t.submitting : t.submit}
        </Button>
      </form>
    </AuthShell>
  )
}

function LoadingFallback() {
  const { dict } = useI18n()
  return (
    <AuthShell>
      <AuthSpinner label={dict.auth.invite.loading} />
    </AuthShell>
  )
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AcceptInviteContent />
    </Suspense>
  )
}
