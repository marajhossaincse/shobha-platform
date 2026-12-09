'use client'

import { useEffect, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps } from '@/components/onboarding/steps'
import { acceptInvitationAction, openInvitationAction } from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { InvitationPreview } from '@/lib/server/onboarding/invitations'
import type { ServiceErrorCode } from '@/lib/server/result'

/** Reads `#token=...` from the address. */
function tokenFromFragment(): string | null {
  const match = window.location.hash.match(/[#&]token=([A-Za-z0-9_-]+)/)
  return match ? match[1] : null
}

// Re-read when only the fragment changes (a link opened again in the same tab).
const onHashChange = (callback: () => void) => {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

export function InvitationStep({
  preview,
  signedInEmail,
  hasCookie,
}: {
  preview: InvitationPreview
  signedInEmail: string | null
  /** Whether the server already holds a token. If not, the link's may be on its way. */
  hasCookie: boolean
}) {
  const router = useRouter()
  const { dict, format } = useI18n()
  const t = dict.onboarding.invitation
  // The server cannot see the fragment; until the browser has checked it,
  // show "opening" rather than "invalid".
  const token = useSyncExternalStore(onHashChange, tokenFromFragment, () => (hasCookie ? null : 'unknown'))
  const opening = token !== null
  const [error, setError] = useState<ServiceErrorCode | null>(null)
  const [accepting, startAccept] = useTransition()

  // Hand the link's token to the server (it keeps it in an httpOnly cookie),
  // then take it out of the address bar and history.
  useEffect(() => {
    const fromLink = token === 'unknown' ? null : token
    if (!fromLink) return
    void openInvitationAction(fromLink).then(() => {
      window.history.replaceState(null, '', window.location.pathname)
      router.refresh()
    })
  }, [token, router])

  const canAccept = preview.status === 'valid' && preview.viewer === 'can_accept'
  const steps = buildOnboardingSteps('secretary', canAccept ? 3 : 1, dict)

  const accept = () => {
    setError(null)
    startAccept(async () => {
      const result = await acceptInvitationAction()
      if (result.ok) router.push(result.data.next)
      else setError(result.code)
    })
  }

  const notice = (title: string, body: string) => (
    <div role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-5">
      <h2 className="font-semibold text-slate-900 mb-1">{title}</h2>
      <p className="text-sm text-slate-700">{body}</p>
    </div>
  )

  let body: React.ReactNode
  if (opening) {
    body = <p className="text-slate-600">{t.opening}</p>
  } else if (preview.status === 'invalid') {
    body = notice(t.invalidTitle, t.invalid)
  } else if (preview.status === 'expired') {
    body = notice(t.expiredTitle, t.expired)
  } else {
    const values = { company: preview.companyName, md: preview.mdName, email: preview.email }
    body = (
      <>
        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">{t.eyebrow}</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{format(t.title, values)}</h1>
          <p className="text-base text-slate-600">{format(t.intro, values)}</p>
        </div>
        <div className="space-y-6">
          {error && <FormAlert>{dict.errors[error]}</FormAlert>}

          {preview.viewer === 'signed_out' && (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-slate-700">{format(t.sentTo, values)}</p>
              </div>
              <Button onClick={() => router.push('/onboarding/secretary/step1')} fullWidth>
                {t.createAccount}
              </Button>
              <Link href="/auth/login" className="block text-center text-sm text-blue-600 hover:underline font-medium">
                {t.signIn}
              </Link>
            </>
          )}

          {preview.viewer === 'can_accept' && (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-slate-700">
                  {format(t.acceptIntro, { ...values, email: signedInEmail ?? '' })}
                </p>
              </div>
              <Button onClick={accept} loading={accepting} fullWidth>
                {t.accept}
              </Button>
            </>
          )}

          {preview.viewer === 'wrong_email' && (
            <>
              {notice(t.invalidTitle, format(t.wrongEmail, { email: signedInEmail ?? '' }))}
              <form action="/auth/signout" method="post">
                <Button type="submit" variant="secondary" fullWidth>
                  {t.signOut}
                </Button>
              </form>
            </>
          )}

          {preview.viewer === 'not_secretary' && notice(t.invalidTitle, t.notSecretary)}
          {preview.viewer === 'busy' && notice(t.invalidTitle, t.busy)}
        </div>
      </>
    )
  }

  return (
    <OnboardingLayout steps={steps} currentStep={canAccept ? 3 : 1} role="secretary">
      <div className="bg-white">{body}</div>
    </OnboardingLayout>
  )
}
