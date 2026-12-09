'use client'

import { useEffect, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import {
  confirmMdAction,
  declineMdAction,
  mdDocumentUrlAction,
  openMdConfirmationAction,
} from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { PACK_ITEMS, type PackDocumentType } from '@/lib/onboarding/pack'
import type { MdConfirmationPreview } from '@/lib/server/onboarding/md-confirmation'
import type { ServiceErrorCode } from '@/lib/server/result'
import type { OnboardingStep } from '@/lib/types/onboarding'
import { parseInput, reasonSchema, type FieldErrors } from '@/lib/validations/onboarding'

function tokenFromFragment(): string | null {
  const match = window.location.hash.match(/[#&]token=([A-Za-z0-9_-]+)/)
  return match ? match[1] : null
}
// Re-read when only the fragment changes (a link opened again in the same tab).
const onHashChange = (callback: () => void) => {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

export function MdConfirmStep({
  preview,
  signedInEmail,
  hasCookie,
}: {
  preview: MdConfirmationPreview
  signedInEmail: string | null
  hasCookie: boolean
}) {
  const router = useRouter()
  const { dict, format, date } = useI18n()
  const t = dict.onboarding.mdConfirm
  const p = dict.onboarding.pack

  const token = useSyncExternalStore(onHashChange, tokenFromFragment, () => (hasCookie ? null : 'unknown'))
  const opening = token !== null

  const [declaration, setDeclaration] = useState(false)
  const [showDecline, setShowDecline] = useState(false)
  const [reason, setReason] = useState('')
  // Kept here because declining clears the cookie, and the page then
  // re-renders without the request.
  const [declined, setDeclined] = useState<{ secretary: string; company: string } | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ServiceErrorCode | null>(null)
  const [busy, startBusy] = useTransition()

  // Hand the link's token to the server, then clear it from the address bar.
  useEffect(() => {
    const fromLink = token === 'unknown' ? null : token
    if (!fromLink) return
    void openMdConfirmationAction(fromLink).then(() => {
      window.history.replaceState(null, '', window.location.pathname)
      router.refresh()
    })
  }, [token, router])

  const signedIn = preview.status === 'valid' && preview.viewer !== 'signed_out'
  const current = declined ? 3 : preview.status === 'valid' && preview.viewer === 'can_confirm' ? 2 : 1
  const steps: OnboardingStep[] = t.steps.map((step, index) => {
    const number = index + 1
    const status: OnboardingStep['status'] =
      number < current || (number === 1 && signedIn) ? 'completed' : number === current ? 'active' : 'pending'
    return { number, title: step.title, subtitle: status === 'completed' ? dict.common.done : step.subtitle, status }
  })

  const notice = (title: string, body: string) => (
    <div role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-5">
      <h2 className="font-semibold text-slate-900 mb-1">{title}</h2>
      <p className="text-sm text-slate-700">{body}</p>
    </div>
  )

  const view = (documentType: PackDocumentType) => {
    // Open the tab now (a popup opened after a wait is often blocked), then point it at the file.
    const tab = window.open('', '_blank')
    if (tab) tab.opener = null
    void mdDocumentUrlAction(documentType).then((result) => {
      if (result.ok && tab) tab.location.href = result.data.url
      else {
        tab?.close()
        if (!result.ok) setError(result.code)
      }
    })
  }

  const confirm = () => {
    setError(null)
    if (!declaration) {
      setFieldErrors({ declaration: 'mustConfirm' })
      return
    }
    setFieldErrors({})
    startBusy(async () => {
      const result = await confirmMdAction()
      if (result.ok) router.push(result.data.next)
      else setError(result.code)
    })
  }

  const decline = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const checked = parseInput(reasonSchema, { reason })
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors)
      return
    }
    setFieldErrors({})
    const names =
      preview.status === 'valid' ? { secretary: preview.secretaryName, company: preview.company.name } : null
    startBusy(async () => {
      const result = await declineMdAction({ reason })
      if (result.ok) setDeclined(names ?? { secretary: '', company: '' })
      else if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      else setError(result.code)
    })
  }

  let body: React.ReactNode
  if (opening) {
    body = <p className="text-slate-600">{t.opening}</p>
  } else if (declined) {
    const values = declined
    body = (
      <div role="status" className="bg-slate-50 border border-slate-200 rounded-lg p-5">
        <h1 className="text-xl font-semibold text-slate-900 mb-1">{t.declinedTitle}</h1>
        <p className="text-sm text-slate-700">{format(t.declined, values)}</p>
      </div>
    )
  } else if (preview.status === 'invalid') {
    body = notice(t.invalidTitle, t.invalid)
  } else if (preview.status === 'expired') {
    body = notice(t.expiredTitle, t.expired)
  } else {
    const values = { secretary: preview.secretaryName, company: preview.company.name, email: preview.email }
    const c = preview.company
    const files = new Map(preview.documents.map((d) => [d.documentType, d.fileName]))
    const row = (label: string, value: string) => (
      <div className="flex justify-between gap-4">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium text-right">{value}</span>
      </div>
    )

    body = (
      <>
        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">{t.eyebrow}</div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{format(t.title, values)}</h1>
          <p className="text-base text-slate-600">{format(t.intro, values)}</p>
        </div>

        <div className="space-y-6">
          {error && <FormAlert>{dict.errors[error]}</FormAlert>}

          <div className="border border-slate-200 rounded-xl p-6">
            <h2 className="font-semibold text-slate-900 mb-4">{t.company}</h2>
            <div className="space-y-2 text-sm">
              {row(t.name, c.name)}
              {row(t.rjscNumber, c.registrationNumber)}
              {row(t.type, c.companyType === 'public' ? dict.companyTypes.public : dict.companyTypes.private)}
              {row(t.incorporated, date(c.incorporationDate, { dateStyle: 'long' }))}
            </div>
          </div>

          {preview.viewer === 'signed_out' && (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-slate-700">{format(t.sentTo, values)}</p>
              </div>
              <Button onClick={() => router.push('/onboarding/md/step1')} fullWidth>
                {t.createAccount}
              </Button>
              <Link href="/auth/login" className="block text-center text-sm text-blue-600 hover:underline font-medium">
                {t.signIn}
              </Link>
            </>
          )}

          {preview.viewer === 'can_confirm' && (
            <>
              <div className="border border-slate-200 rounded-xl p-6">
                <h2 className="font-semibold text-slate-900 mb-4">{format(t.documents, values)}</h2>
                <ul className="space-y-2 text-sm">
                  {PACK_ITEMS.flatMap(({ item, files: types }) =>
                    types.map((type) => {
                      const label =
                        types.length > 1
                          ? `${dict.onboarding.documents[item].label} · ${type === 'nid_front' ? p.nidFront : p.nidBack}`
                          : dict.onboarding.documents[item].label
                      return (
                        <li key={type} className="flex items-center justify-between gap-4">
                          <span>
                            {label}
                            {files.get(type) && (
                              <span className="ml-2 text-xs text-slate-500">{files.get(type)}</span>
                            )}
                          </span>
                          {files.has(type) && (
                            <button
                              type="button"
                              onClick={() => view(type)}
                              className="text-blue-600 hover:underline font-semibold flex-shrink-0"
                            >
                              {t.view}
                            </button>
                          )}
                        </li>
                      )
                    })
                  )}
                </ul>
              </div>

              <div>
                <label className="flex items-start gap-3 cursor-pointer p-4 border-2 border-blue-200 rounded-lg">
                  <input
                    type="checkbox"
                    checked={declaration}
                    onChange={(e) => setDeclaration(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700">{format(t.declaration, values)}</span>
                </label>
                {fieldErrors.declaration && (
                  <p className="mt-1.5 text-xs text-red-600">{dict.validation[fieldErrors.declaration]}</p>
                )}
              </div>

              <Button onClick={confirm} loading={busy && !showDecline} fullWidth>
                {format(t.confirm, values)}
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
          {preview.viewer === 'not_md' && notice(t.invalidTitle, t.notMd)}
          {preview.viewer === 'busy' && notice(t.invalidTitle, t.busy)}

          <div className="border-t border-slate-200 pt-6">
            <h2 className="font-semibold text-slate-900 mb-1">{t.declineTitle}</h2>
            <p className="text-sm text-slate-600 mb-4">{format(t.declineIntro, values)}</p>
            {showDecline ? (
              <form onSubmit={decline} noValidate className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="decline-reason" className="block text-sm font-medium text-slate-700">
                    {t.reason}
                  </label>
                  <textarea
                    id="decline-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    aria-invalid={Boolean(fieldErrors.reason)}
                    placeholder={t.reasonPlaceholder}
                    className={`w-full px-4 py-2.5 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                      fieldErrors.reason ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                  />
                  {fieldErrors.reason && <p className="text-xs text-red-600">{dict.validation[fieldErrors.reason]}</p>}
                </div>
                <Button type="submit" variant="secondary" loading={busy} fullWidth>
                  {t.decline}
                </Button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowDecline(true)}
                className="text-sm text-red-700 hover:underline font-semibold"
              >
                {t.declineShow}
              </button>
            )}
          </div>
        </div>
      </>
    )
  }

  return (
    <OnboardingLayout steps={steps} currentStep={current} role="md">
      <div className="bg-white">{body}</div>
    </OnboardingLayout>
  )
}
