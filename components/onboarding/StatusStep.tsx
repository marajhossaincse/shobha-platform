'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Clock, FileCheck } from 'lucide-react'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import {
  changeMdDetailsAction,
  resendMdConfirmationAction,
  resendSecretaryInvitationAction,
  withdrawAction,
} from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { OnboardingStatus } from '@/lib/server/onboarding/status'
import type { ServiceErrorCode } from '@/lib/server/result'
import { mdDetailsSchema, parseInput, type FieldErrors } from '@/lib/validations/onboarding'

type Item = { title: string; detail: string; status: 'done' | 'active' | 'pending' }

const OPEN = ['draft', 'awaiting_md_confirmation', 'under_review', 'changes_requested']

export function StatusStep({ status }: { status: OnboardingStatus }) {
  const router = useRouter()
  const { dict, format, date, stepOf } = useI18n()
  const t = dict.onboarding.status
  const p = dict.onboarding.pack
  const { role, state } = status
  const steps = buildOnboardingSteps(role, state === 'approved' ? 6 : 5, dict)

  const [error, setError] = useState<ServiceErrorCode | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [changing, setChanging] = useState(false)
  const [md, setMd] = useState({
    fullName: status.md?.name ?? '',
    email: status.md?.email ?? '',
    mobile: status.md?.phone?.replace(/^\+880/, '') ?? '',
    namedInFormXii: false,
  })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [busy, startBusy] = useTransition()

  const day = (iso: string | null) => (iso ? date(iso, { dateStyle: 'long' }) : '')
  const values = {
    company: status.companyName,
    md: status.md?.name ?? dict.roles.md,
    secretary: status.secretary?.name ?? dict.roles.secretary,
  }
  const open = OPEN.includes(state)
  const reviewing = state === 'under_review' || state === 'changes_requested'

  // --- Heading -------------------------------------------------------------
  let title = ''
  let intro = ''
  if (state === 'awaiting_md_confirmation') {
    title = t.awaitingMd
    intro = t.awaitingMdIntro
  } else if (state === 'draft') {
    title = status.mdConfirmedAt ? t.preparingPack : t.awaitingSecretary
    intro = status.mdConfirmedAt ? t.preparingPackIntro : t.awaitingSecretaryIntro
  } else if (state === 'under_review') {
    title = t.underReview
    intro = t.underReviewIntro
  } else if (state === 'changes_requested') {
    title = t.changesRequested
    intro = role === 'secretary' ? t.changesRequestedSecretary : t.changesRequestedMd
  } else if (state === 'approved') {
    title = t.approved
    intro = t.approvedIntro
  } else {
    title = state === 'withdrawn' ? t.withdrawn : status.closedBy === 'md' ? t.mdDeclined : t.rejected
    intro = t.closedIntro
  }

  // --- Timeline ------------------------------------------------------------
  const link = status.pendingLink
  const packItem: Item = status.submittedAt
    ? { title: t.packSubmitted, detail: format(t.packDone, { date: day(status.submittedAt), count: status.documentCount }), status: 'done' }
    : { title: t.packSubmitted, detail: t.packPending, status: status.mdConfirmedAt ? 'active' : 'pending' }
  const reviewItem: Item = {
    title: t.shobhaChecks,
    detail: t.shobhaChecksDetail,
    status: state === 'approved' ? 'done' : reviewing ? 'active' : 'pending',
  }
  const liveItem: Item = {
    title: format(t.goesLive, values),
    detail: t.goesLiveDetail,
    status: state === 'approved' ? 'done' : 'pending',
  }
  let items: Item[]
  if (status.startedBy === 'md' && role === 'md') {
    items = [
      { title: t.companyAdded, detail: format(t.companyAddedDetail, { date: day(status.createdAt), company: status.companyName }), status: 'done' },
      status.mdConfirmedAt
        ? { title: format(t.secretaryAccepts, values), detail: t.accepted, status: 'done' }
        : {
            title: format(t.secretaryAccepts, values),
            detail: link ? format(t.invitationSent, { email: link.email, date: day(link.expiresAt) }) : '',
            status: 'active',
          },
      packItem,
      reviewItem,
      liveItem,
    ]
  } else {
    const mdItem: Item = status.mdConfirmedAt
      ? {
          title: role === 'md' ? format(t.youConfirmed, values) : format(t.mdConfirms, values),
          detail: format(t.mdConfirmed, { date: day(status.mdConfirmedAt) }),
          status: 'done',
        }
      : {
          title: format(t.mdConfirms, values),
          detail: link ? format(t.mdLinkSent, { email: link.email, date: day(link.expiresAt) }) : '',
          status: 'active',
        }
    // MD-first: the MD chose the Secretary before the pack; Secretary-first: after.
    items = status.startedBy === 'md' ? [mdItem, packItem, reviewItem, liveItem] : [packItem, mdItem, reviewItem, liveItem]
  }

  // --- Actions -------------------------------------------------------------
  const waitMessage = () =>
    link?.nextSendAt ? format(t.resendAt, { time: date(link.nextSendAt, { timeStyle: 'short' }) }) : t.sendLimit

  const run = (action: () => Promise<{ ok: boolean; code?: ServiceErrorCode }>, done: string) => {
    setError(null)
    setMessage(null)
    startBusy(async () => {
      const result = await action()
      if (result.ok) {
        setMessage(done)
        router.refresh()
      } else if (result.code === 'rate_limited') {
        setMessage(waitMessage())
      } else if (result.code) {
        setError(result.code)
      }
    })
  }

  const resend = () =>
    run(role === 'secretary' ? resendMdConfirmationAction : resendSecretaryInvitationAction, t.resent)

  const saveMd = (e: React.FormEvent) => {
    e.preventDefault()
    const checked = parseInput(mdDetailsSchema, md)
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors)
      return
    }
    setFieldErrors({})
    setError(null)
    setMessage(null)
    startBusy(async () => {
      const result = await changeMdDetailsAction(md)
      if (result.ok) {
        setChanging(false)
        setMessage(t.changeMdDone)
        router.refresh()
      } else if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors)
      } else if (result.code === 'rate_limited') {
        setMessage(waitMessage())
      } else {
        setError(result.code)
      }
    })
  }

  const withdraw = () => {
    setError(null)
    startBusy(async () => {
      const result = await withdrawAction()
      if (result.ok) {
        setConfirmWithdraw(false)
        router.refresh()
      } else setError(result.code)
    })
  }

  const errorFor = (field: string) => (fieldErrors[field] ? dict.validation[fieldErrors[field]] : undefined)
  const linkAction = (label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} disabled={busy} className="text-sm text-blue-600 hover:underline font-medium disabled:opacity-50">
      {label}
    </button>
  )

  return (
    <OnboardingLayout steps={steps} currentStep={5} role={role}>
      <div className="bg-white">
        <div className="mb-8">
          <div className={`text-sm font-semibold mb-2 ${open ? 'text-orange-700' : 'text-slate-500'}`}>
            {stepOf(5, ONBOARDING_TOTAL_STEPS)}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{format(title, values)}</h1>
          <p className="text-base text-slate-600">{format(intro, values)}</p>
        </div>

        <div className="space-y-6">
          {error && <FormAlert>{dict.errors[error]}</FormAlert>}
          {message && (
            <div role="status" className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
              {message}
            </div>
          )}

          {status.reviewNote && (state === 'changes_requested' || state === 'rejected') && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                {status.closedBy === 'md' ? t.noteFromMd : t.noteFromShobha}
              </h2>
              <p className="text-sm text-slate-700 whitespace-pre-line">{status.reviewNote}</p>
            </div>
          )}

          {(open || state === 'approved') && (
            <ol className="space-y-6">
              {items.map((item) => (
                <li key={item.title} className="flex gap-4" aria-current={item.status === 'active' ? 'step' : undefined}>
                  <div
                    className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                      item.status === 'done'
                        ? 'bg-green-500'
                        : item.status === 'active'
                          ? 'bg-amber-100 border-2 border-amber-500'
                          : 'bg-slate-100 border-2 border-slate-300'
                    }`}
                  >
                    {item.status === 'done' ? (
                      <Check className="w-6 h-6 text-white" />
                    ) : item.status === 'active' ? (
                      <Clock className="w-6 h-6 text-amber-700" />
                    ) : (
                      <FileCheck className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1">{item.title}</h3>
                    {item.detail && <p className="text-sm text-slate-600">{item.detail}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {/* Chasing the other person */}
          {link && open && (
            <div className="flex flex-wrap gap-3 items-center">
              {link.nextSendAt
                ? linkAction(role === 'secretary' ? t.resendMd : t.resendSecretary, resend)
                : <span className="text-sm text-slate-500">{t.sendLimit}</span>}
              <span className="text-slate-300">·</span>
              {role === 'secretary'
                ? linkAction(t.changeMd, () => setChanging((v) => !v))
                : linkAction(t.changeSecretary, () => router.push('/onboarding/md/step4'))}
            </div>
          )}

          {changing && (
            <form onSubmit={saveMd} noValidate className="border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-semibold text-slate-900">{t.changeMdTitle}</h2>
              <FormInput label={p.mdName} type="text" autoComplete="off" value={md.fullName}
                onChange={(e) => setMd({ ...md, fullName: e.target.value })} error={errorFor('fullName')} />
              <FormInput label={p.mdEmail} type="email" autoComplete="off" value={md.email}
                onChange={(e) => setMd({ ...md, email: e.target.value })} helpText={p.mdEmailHelp} error={errorFor('email')} />
              <div className="space-y-1.5">
                <label htmlFor="change-md-mobile" className="block text-sm font-medium text-slate-700">{p.mdMobile}</label>
                <div className="flex gap-2">
                  <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">+880</div>
                  <input id="change-md-mobile" type="tel" autoComplete="off" value={md.mobile}
                    onChange={(e) => setMd({ ...md, mobile: e.target.value })} aria-invalid={Boolean(fieldErrors.mobile)}
                    className={`flex-1 min-w-0 px-4 py-2.5 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      fieldErrors.mobile ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`} />
                </div>
                {fieldErrors.mobile && <p className="text-xs text-red-600">{errorFor('mobile')}</p>}
              </div>
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={md.namedInFormXii}
                    onChange={(e) => setMd({ ...md, namedInFormXii: e.target.checked })}
                    className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500" />
                  <span className="text-sm text-slate-700">{p.mdConfirm}</span>
                </label>
                {fieldErrors.namedInFormXii && <p className="mt-1.5 text-xs text-red-600">{errorFor('namedInFormXii')}</p>}
              </div>
              <Button type="submit" loading={busy} fullWidth>{t.changeMdSubmit}</Button>
            </form>
          )}

          {/* Next step for the person */}
          {state === 'changes_requested' && role === 'secretary' && (
            <Button onClick={() => router.push('/onboarding/secretary/step4')} fullWidth>{t.fixPack}</Button>
          )}
          {state === 'approved' && (
            <Button onClick={() => router.push(`/${role}`)} fullWidth>{t.goToDashboard}</Button>
          )}
          {!open && state !== 'approved' && (
            <Button onClick={() => router.push(`/onboarding/${role}/step3`)} fullWidth>{t.startAgain}</Button>
          )}

          {open && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700">{format(t.notice, values)}</p>
              </div>
            </div>
          )}

          {open && !confirmWithdraw && (
            <div className="pt-6 border-t border-slate-200">
              <button type="button" onClick={() => setConfirmWithdraw(true)} className="text-sm text-red-700 hover:underline font-semibold">
                {t.withdraw}
              </button>
            </div>
          )}

          {confirmWithdraw && (
            <div role="alertdialog" aria-labelledby="withdraw-text" className="border-2 border-red-200 bg-red-50 rounded-lg p-5 space-y-4">
              <p id="withdraw-text" className="text-sm text-slate-800">{t.withdrawConfirm}</p>
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setConfirmWithdraw(false)}>{t.withdrawNo}</Button>
                <button type="button" onClick={withdraw} disabled={busy}
                  className="px-5 py-2.5 rounded-full bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50">
                  {t.withdrawYes}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </OnboardingLayout>
  )
}
