'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { FormAlert } from '@/components/onboarding/FormAlert'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { saveCompanyAction, searchCompanyAction } from '@/app/onboarding/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ServiceErrorCode } from '@/lib/server/result'
import {
  companySchema,
  parseInput,
  todayInDhaka,
  type FieldErrors,
} from '@/lib/validations/onboarding'

type Role = 'secretary' | 'md'
type CompanyType = 'private' | 'public'

export type CompanyFormValues = {
  name: string
  registrationNumber: string
  incorporationDate: string // YYYY-MM-DD
  companyType: CompanyType
  registeredAddress: string
}

const EMPTY: CompanyFormValues = {
  name: '',
  registrationNumber: '',
  incorporationDate: '',
  companyType: 'private',
  registeredAddress: '',
}

const RJSC_EXAMPLE = 'C-123456/2021'

/**
 * Step 3. With `initial` (the person already added a company and came back)
 * the form opens straight away for editing; otherwise they search first.
 */
export function CompanyStep({ role, initial }: { role: Role; initial: CompanyFormValues | null }) {
  const router = useRouter()
  const { dict, format, stepOf } = useI18n()
  const c = dict.onboarding.company

  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState<null | 'found' | 'notFound'>(initial ? 'notFound' : null)
  const [form, setForm] = useState<CompanyFormValues>(initial ?? EMPTY)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<ServiceErrorCode | null>(null)
  const [searching, startSearch] = useTransition()
  const [saving, startSave] = useTransition()

  const steps = buildOnboardingSteps(role, 3, dict)
  const showForm = searched === 'notFound'
  const errorFor = (field: string) => (fieldErrors[field] ? dict.validation[fieldErrors[field]] : undefined)
  const set = <K extends keyof CompanyFormValues>(key: K, value: CompanyFormValues[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const handleSearch = () => {
    const q = query.trim()
    if (!q) return
    setFormError(null)
    startSearch(async () => {
      const result = await searchCompanyAction(q)
      if (!result.ok) {
        setFormError(result.code)
        return
      }
      if (result.data.exists) {
        setSearched('found')
        return
      }
      setSearched('notFound')
      // Carry the search into the form: digits suggest an RJSC number.
      setForm((current) =>
        /\d/.test(q)
          ? { ...current, registrationNumber: current.registrationNumber || q }
          : { ...current, name: current.name || q }
      )
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const checked = parseInput(companySchema, form)
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors)
      return
    }
    setFieldErrors({})
    startSave(async () => {
      const result = await saveCompanyAction(form)
      if (result.ok) {
        router.push(result.data.next)
        return
      }
      if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      if (result.code === 'company_exists') {
        setSearched('found')
        return
      }
      if (result.code !== 'invalid_input') setFormError(result.code)
    })
  }

  const typeOption = (value: CompanyType | 'listed') => {
    const disabled = value === 'listed'
    return (
      <label key={value} className={`flex-1 ${disabled ? 'cursor-not-allowed' : ''}`}>
        <input
          type="radio"
          name="companyType"
          value={value}
          checked={!disabled && form.companyType === value}
          disabled={disabled}
          onChange={() => !disabled && set('companyType', value)}
          className="sr-only peer"
        />
        <div
          className={`px-4 py-3 border-2 rounded-lg text-center font-medium text-sm peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 ${
            disabled
              ? 'border-slate-200 text-slate-400'
              : 'border-slate-300 cursor-pointer peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:text-blue-700 hover:bg-slate-50'
          }`}
        >
          {dict.companyTypes[value]}
          {disabled && <> · {dict.common.later}</>}
        </div>
      </label>
    )
  }

  return (
    <OnboardingLayout steps={steps} currentStep={3} role={role}>
      <div className="bg-white">
        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            {stepOf(3, ONBOARDING_TOTAL_STEPS)}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{c.title}</h1>
          <p className="text-base text-slate-600">
            {role === 'secretary' ? c.secretaryIntro : c.mdIntro}
          </p>
        </div>

        <div className="space-y-6">
          {formError && <FormAlert>{dict.errors[formError]}</FormAlert>}

          {!initial && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
              <label htmlFor="company-search" className="block text-sm font-medium text-slate-700 mb-3">
                {c.searchLabel}
              </label>
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    id="company-search"
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      if (searched === 'found') setSearched(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleSearch()
                      }
                    }}
                    className="w-full pl-12 pr-4 py-3 text-base border-2 border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={c.searchPlaceholder}
                  />
                </div>
                <Button
                  type="button"
                  onClick={handleSearch}
                  loading={searching}
                  disabled={!query.trim()}
                  variant={showForm ? 'secondary' : 'primary'}
                >
                  {showForm ? c.searchAgain : c.search}
                </Button>
              </div>
              {searched === 'notFound' && query.trim() && (
                <p className="mt-3 text-sm text-blue-700">{format(c.noMatch, { query: query.trim() })}</p>
              )}
            </div>
          )}

          {searched === 'found' && (
            <div role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full border-2 border-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700">{c.found}</p>
              </div>
            </div>
          )}

          {showForm && (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <h2 className="font-semibold text-slate-900 mb-1">{c.detailsTitle}</h2>
                {initial && <p className="text-sm text-slate-600 mb-4">{c.editing}</p>}

                <div className="space-y-4 mt-4">
                  <FormInput
                    label={c.nameExact}
                    type="text"
                    value={form.name}
                    onChange={(e) => set('name', e.target.value)}
                    placeholder={c.namePlaceholder}
                    error={errorFor('name')}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormInput
                      label={c.rjscNumber}
                      type="text"
                      value={form.registrationNumber}
                      onChange={(e) => set('registrationNumber', e.target.value)}
                      placeholder={RJSC_EXAMPLE}
                      helpText={format(c.rjscHelp, { example: RJSC_EXAMPLE })}
                      error={errorFor('registrationNumber')}
                    />
                    <FormInput
                      label={c.incorporationDate}
                      type="date"
                      max={todayInDhaka()}
                      value={form.incorporationDate}
                      onChange={(e) => set('incorporationDate', e.target.value)}
                      error={errorFor('incorporationDate')}
                    />
                  </div>

                  <fieldset>
                    <legend className="block text-sm font-medium text-slate-700 mb-3">{c.type}</legend>
                    <div className="flex gap-3">
                      {typeOption('private')}
                      {typeOption('public')}
                      {typeOption('listed')}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{c.listedLater}</p>
                    {fieldErrors.companyType && (
                      <p className="text-xs text-red-600">{errorFor('companyType')}</p>
                    )}
                  </fieldset>

                  <div className="space-y-1.5">
                    <label htmlFor="registered-address" className="block text-sm font-medium text-slate-700">
                      {c.registeredOffice}
                    </label>
                    <textarea
                      id="registered-address"
                      value={form.registeredAddress}
                      onChange={(e) => set('registeredAddress', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.registeredAddress)}
                      className={`w-full px-4 py-2.5 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                        fieldErrors.registeredAddress ? 'border-red-300 bg-red-50' : 'border-slate-300'
                      }`}
                      rows={2}
                      placeholder={c.addressPlaceholder}
                    />
                    {fieldErrors.registeredAddress && (
                      <p className="text-xs text-red-600">{errorFor('registeredAddress')}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-700">{c.checkNotice}</p>
                </div>
              </div>

              {!initial && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full border-2 border-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-slate-700">{c.duplicateNotice}</p>
                  </div>
                </div>
              )}

              <Button type="submit" loading={saving} fullWidth>
                {role === 'secretary' ? c.secretarySubmit : c.mdSubmit}
              </Button>
            </form>
          )}

        </div>
      </div>
    </OnboardingLayout>
  )
}
