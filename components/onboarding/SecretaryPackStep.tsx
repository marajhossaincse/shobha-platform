'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, Upload } from 'lucide-react'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import {
  confirmUploadAction,
  removeDocumentAction,
  requestUploadAction,
  saveMdDetailsAction,
  submitApplicationAction,
} from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { DOCUMENT_BUCKET, PACK_ITEMS, type PackDocumentType } from '@/lib/onboarding/pack'
import type { UploadedDocument } from '@/lib/server/onboarding/documents'
import type { ServiceErrorCode } from '@/lib/server/result'
import { createClient } from '@/lib/supabase/client'
import {
  mdDetailsSchema,
  parseInput,
  uploadRequestSchema,
  type FieldErrors,
  type ValidationCode,
} from '@/lib/validations/onboarding'

export type PackCompany = { name: string; registrationNumber: string; companyType: 'private' | 'public' }
export type PackMd = { fullName: string; email: string; mobile: string; namedInFormXii: boolean }

type Page = 'documents' | 'md' | 'review'
type SlotState = { busy: boolean; error: ValidationCode | 'uploadFailed' | null }

const TOTAL_FILES = PACK_ITEMS.reduce((n, i) => n + i.files.length, 0)

/** +8801XXXXXXXXX -> 1XXXXXXXXX, for the box after the +880 prefix. */
function localMobile(stored: string): string {
  return stored.startsWith('+880') ? stored.slice(4) : stored
}

export function SecretaryPackStep({
  company,
  initialDocuments,
  initialMd,
  mdChoseSecretary = false,
}: {
  company: PackCompany
  initialDocuments: UploadedDocument[]
  initialMd: PackMd | null
  /** MD-first: the MD invited this Secretary; their details come from the MD's account. */
  mdChoseSecretary?: boolean
}) {
  const router = useRouter()
  const { dict, format, number, stepOf } = useI18n()
  const p = dict.onboarding.pack
  const steps = buildOnboardingSteps('secretary', 4, dict)

  const [page, setPage] = useState<Page>('documents')
  const [docs, setDocs] = useState<Map<PackDocumentType, UploadedDocument>>(
    () => new Map(initialDocuments.map((d) => [d.documentType, d]))
  )
  const [slots, setSlots] = useState<Partial<Record<PackDocumentType, SlotState>>>({})
  const [md, setMd] = useState<PackMd>(
    initialMd
      ? { ...initialMd, mobile: localMobile(initialMd.mobile) }
      : { fullName: '', email: '', mobile: '', namedInFormXii: false }
  )
  const [mdSaved, setMdSaved] = useState(initialMd !== null && initialMd.namedInFormXii)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<ServiceErrorCode | null>(null)
  const [submitProblems, setSubmitProblems] = useState<string[]>([])
  const [declaration, setDeclaration] = useState(false)
  const [saving, startSave] = useTransition()

  const uploadedCount = docs.size
  const allUploaded = uploadedCount === TOTAL_FILES
  const errorFor = (field: string) => (fieldErrors[field] ? dict.validation[fieldErrors[field]] : undefined)
  const setSlot = (type: PackDocumentType, state: SlotState) =>
    setSlots((current) => ({ ...current, [type]: state }))

  const go = (next: Page) => {
    setFormError(null)
    setFieldErrors({})
    setSubmitProblems([])
    setPage(next)
    window.scrollTo({ top: 0 })
  }

  async function upload(type: PackDocumentType, file: File) {
    const request = { documentType: type, contentType: file.type, size: file.size }
    const checked = parseInput(uploadRequestSchema, request)
    if (!checked.ok) {
      const code = checked.fieldErrors.contentType ?? checked.fieldErrors.size ?? 'fileTypeWrong'
      setSlot(type, { busy: false, error: code })
      return
    }
    setSlot(type, { busy: true, error: null })
    try {
      const target = await requestUploadAction(request)
      if (!target.ok) throw new Error(target.code)

      const { error } = await createClient()
        .storage.from(DOCUMENT_BUCKET)
        .uploadToSignedUrl(target.data.path, target.data.token, file, { contentType: file.type })
      if (error) throw error

      const saved = await confirmUploadAction({ documentType: type, path: target.data.path, fileName: file.name })
      if (!saved.ok) {
        setSlot(type, { busy: false, error: saved.fieldErrors?.file ?? 'uploadFailed' })
        return
      }
      setDocs((current) => new Map(current).set(type, saved.data))
      setSlot(type, { busy: false, error: null })
    } catch {
      setSlot(type, { busy: false, error: 'uploadFailed' })
    }
  }

  async function remove(type: PackDocumentType) {
    setSlot(type, { busy: true, error: null })
    const result = await removeDocumentAction({ documentType: type })
    if (!result.ok) {
      setSlot(type, { busy: false, error: 'uploadFailed' })
      return
    }
    setDocs((current) => {
      const next = new Map(current)
      next.delete(type)
      return next
    })
    setSlot(type, { busy: false, error: null })
  }

  const slotError = (state: SlotState | undefined) => {
    if (!state?.error) return null
    return state.error === 'uploadFailed' ? p.uploadFailed : dict.validation[state.error]
  }

  const fileSlot = (type: PackDocumentType, label: string | null) => {
    const doc = docs.get(type)
    const state = slots[type]
    const inputId = `file-${type}`
    const picker = (
      <input
        id={inputId}
        type="file"
        className="sr-only"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        disabled={state?.busy}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void upload(type, file)
        }}
      />
    )
    return (
      <div key={type} className="space-y-2" data-testid={`slot-${type}`}>
        {label && <div className="text-xs font-semibold text-slate-600">{label}</div>}
        {doc ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 truncate" title={doc.fileName}>
              {doc.fileName}
            </span>
            <span className="flex items-center gap-3 flex-shrink-0">
              <label htmlFor={inputId} className="text-xs text-blue-600 hover:underline font-medium cursor-pointer">
                {state?.busy ? p.uploading : p.replace}
                {picker}
              </label>
              <button
                type="button"
                onClick={() => void remove(type)}
                disabled={state?.busy}
                className="text-xs text-slate-500 hover:text-red-600 hover:underline font-medium"
              >
                {p.remove}
              </button>
            </span>
          </div>
        ) : (
          <label htmlFor={inputId} className="block">
            {picker}
            <div
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-colors ${
                state?.busy ? 'bg-blue-300 text-white cursor-wait' : 'bg-blue-600 text-white cursor-pointer hover:bg-blue-700'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span className="text-sm font-semibold">{state?.busy ? p.uploading : p.upload}</span>
            </div>
          </label>
        )}
        {slotError(state) && (
          <p role="alert" className="text-xs text-red-600">
            {slotError(state)}
          </p>
        )}
      </div>
    )
  }

  const header = (title: string, intro: string, back: () => void) => (
    <>
      <button
        type="button"
        onClick={back}
        className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        {dict.common.back}
      </button>
      <div className="mb-8">
        <div className="text-sm font-semibold text-orange-700 mb-2">{stepOf(4, ONBOARDING_TOTAL_STEPS)}</div>
        <h1 className="text-3xl font-bold text-slate-900 mb-3">{title}</h1>
        <p className="text-base text-slate-600">{intro}</p>
      </div>
    </>
  )

  const saveMd = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const checked = parseInput(mdDetailsSchema, md)
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors)
      return
    }
    setFieldErrors({})
    startSave(async () => {
      const result = await saveMdDetailsAction(md)
      if (result.ok) {
        setMdSaved(true)
        go('review')
        return
      }
      if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      if (result.code !== 'invalid_input') setFormError(result.code)
    })
  }

  const submit = () => {
    setFormError(null)
    setSubmitProblems([])
    if (!declaration) {
      setFieldErrors({ declaration: 'mustConfirm' })
      return
    }
    setFieldErrors({})
    startSave(async () => {
      const result = await submitApplicationAction({ declaration })
      if (result.ok) {
        router.push(result.data.next)
        return
      }
      const problems: string[] = []
      if (result.fieldErrors?.documents) problems.push(p.docsMissing)
      if (result.fieldErrors?.mdDetails) problems.push(p.mdMissing)
      if (problems.length > 0) setSubmitProblems(problems)
      else setFormError(result.code)
    })
  }

  let body: React.ReactNode
  if (page === 'documents') {
    body = (
      <>
        {header(p.title, format(p.intro, { count: PACK_ITEMS.length }), () => router.push('/onboarding/secretary/step3'))}
        <div className="space-y-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-green-800">
                {format(p.progress, { uploaded: uploadedCount, total: TOTAL_FILES })}
              </span>
              <span className="text-xs text-slate-600">{p.fileRules}</span>
            </div>
            <div className="w-full bg-green-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${(uploadedCount / TOTAL_FILES) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {PACK_ITEMS.map(({ item, files }, index) => {
              const doc = dict.onboarding.documents[item]
              const complete = files.every((f) => docs.has(f))
              return (
                <div
                  key={item}
                  className={`border-2 rounded-xl p-5 transition-all ${
                    complete ? 'border-green-300 bg-green-50' : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="text-sm font-semibold text-slate-900">{number(index + 1)}</div>
                    {complete && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                        <Check className="w-3.5 h-3.5" />
                        {p.uploaded}
                      </div>
                    )}
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">{doc.label}</h3>
                  <p className="text-sm text-slate-600 mb-4">{doc.description}</p>
                  <div className="space-y-3">
                    {files.length === 1
                      ? fileSlot(files[0], null)
                      : files.map((f) => fileSlot(f, f === 'nid_front' ? p.nidFront : p.nidBack))}
                  </div>
                </div>
              )
            })}
          </div>

          <Button onClick={() => go('md')} disabled={!allUploaded} fullWidth>
            {p.docsSubmit}
          </Button>
        </div>
      </>
    )
  } else if (page === 'md') {
    body = (
      <>
        {header(p.mdTitle, p.mdIntro, () => go('documents'))}
        <form onSubmit={saveMd} noValidate className="space-y-6">
          {formError && <FormAlert>{dict.errors[formError]}</FormAlert>}
          {mdChoseSecretary ? (
            <div className="border border-slate-200 rounded-xl p-6 space-y-2 text-sm">
              <p className="text-slate-600 mb-3">{p.mdChoseYou}</p>
              <div className="flex justify-between gap-4">
                <span className="text-slate-600">{p.name}</span>
                <span className="font-medium">{md.fullName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-600">{p.mobile}</span>
                <span className="font-medium">+880 {md.mobile}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-600">{p.email}</span>
                <span className="font-medium break-all">{md.email}</span>
              </div>
            </div>
          ) : (
          <>
          <FormInput
            label={p.mdName}
            type="text"
            autoComplete="off"
            value={md.fullName}
            onChange={(e) => setMd({ ...md, fullName: e.target.value })}
            error={errorFor('fullName')}
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="md-mobile" className="block text-sm font-medium text-slate-700">
                {p.mdMobile}
              </label>
              <div className="flex gap-2">
                <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">
                  +880
                </div>
                <input
                  id="md-mobile"
                  type="tel"
                  autoComplete="off"
                  value={md.mobile}
                  onChange={(e) => setMd({ ...md, mobile: e.target.value })}
                  aria-invalid={Boolean(fieldErrors.mobile)}
                  className={`flex-1 min-w-0 px-4 py-2.5 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    fieldErrors.mobile ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="17XX-XXXXXX"
                />
              </div>
              {fieldErrors.mobile ? (
                <p className="text-xs text-red-600">{errorFor('mobile')}</p>
              ) : (
                <p className="text-xs text-slate-500">{p.mdMobileHelp}</p>
              )}
            </div>

            <FormInput
              label={p.mdEmail}
              type="email"
              autoComplete="off"
              value={md.email}
              onChange={(e) => setMd({ ...md, email: e.target.value })}
              helpText={p.mdEmailHelp}
              error={errorFor('email')}
            />
          </div>
          </>
          )}

          <div>
            <label className="flex items-start gap-3 cursor-pointer p-4 border-2 border-blue-200 rounded-lg bg-blue-50">
              <input
                type="checkbox"
                checked={md.namedInFormXii}
                onChange={(e) => setMd({ ...md, namedInFormXii: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-900">{p.mdConfirm}</span>
            </label>
            {fieldErrors.namedInFormXii && (
              <p className="mt-1.5 text-xs text-red-600">{errorFor('namedInFormXii')}</p>
            )}
          </div>

          <Button type="submit" loading={saving} fullWidth>
            {p.mdSubmit}
          </Button>
        </form>
      </>
    )
  } else {
    const row = (label: string, value: string) => (
      <div className="flex justify-between gap-4">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium text-right break-all">{value}</span>
      </div>
    )
    const section = (title: string, onEdit: () => void, children: React.ReactNode) => (
      <div className="border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={onEdit} className="text-sm text-blue-600 hover:underline font-semibold">
            {dict.common.edit}
          </button>
        </div>
        {children}
      </div>
    )
    body = (
      <>
        {header(p.reviewTitle, p.reviewIntro, () => go('md'))}
        <div className="space-y-6">
          {formError && <FormAlert>{dict.errors[formError]}</FormAlert>}
          {submitProblems.length > 0 && <FormAlert>{submitProblems.join(' ')}</FormAlert>}

          {section(p.company, () => router.push('/onboarding/secretary/step3'), (
            <div className="space-y-2 text-sm">
              {row(p.name, company.name)}
              {row(p.rjscNumber, company.registrationNumber)}
              {row(p.type, dict.companyTypes[company.companyType])}
            </div>
          ))}

          {section(p.documents, () => go('documents'), (
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {PACK_ITEMS.map(({ item, files }) => (
                <div key={item} className="flex items-center gap-2">
                  {files.every((f) => docs.has(f)) ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border-2 border-amber-500" />
                  )}
                  <span>{dict.onboarding.documents[item].label}</span>
                </div>
              ))}
            </div>
          ))}

          {section(dict.roles.md, () => go('md'), (
            <div className="space-y-2 text-sm">
              {mdSaved ? (
                <>
                  {row(p.name, md.fullName)}
                  {row(p.mobile, `+880 ${md.mobile}`)}
                  {row(p.email, md.email)}
                </>
              ) : (
                <p className="text-amber-700">{p.mdMissing}</p>
              )}
            </div>
          ))}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">{p.directorsNotice}</p>
            </div>
          </div>

          <div>
            <label className="flex items-start gap-3 cursor-pointer p-4 border-2 border-blue-200 rounded-lg">
              <input
                type="checkbox"
                checked={declaration}
                onChange={(e) => setDeclaration(e.target.checked)}
                className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">{p.declaration}</span>
            </label>
            {fieldErrors.declaration && (
              <p className="mt-1.5 text-xs text-red-600">{errorFor('declaration')}</p>
            )}
          </div>

          <Button onClick={submit} loading={saving} fullWidth>
            {p.reviewSubmit}
          </Button>
        </div>
      </>
    )
  }

  return (
    <OnboardingLayout steps={steps} currentStep={4} role="secretary">
      <div className="bg-white">{body}</div>
    </OnboardingLayout>
  )
}
