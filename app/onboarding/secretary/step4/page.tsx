'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { FormInput } from '@/components/onboarding/FormInput'
import { Button } from '@/components/onboarding/Button'
import { DOCUMENT_TYPES, DocumentType } from '@/lib/types/onboarding'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { ArrowLeft, Upload, Check, X, Loader2 } from 'lucide-react'

export default function SecretaryStep4() {
  const router = useRouter()
  const { dict, format, number, stepOf } = useI18n()
  const p = dict.onboarding.pack
  const [uploadedDocs, setUploadedDocs] = useState<Record<DocumentType, boolean>>({
    boardResolution: false,
    certificateOfIncorporation: false,
    formXII: false,
    moaAndAoa: false,
    scheduleX: false,
    nid: false,
  })

  const [mdDetails, setMdDetails] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    confirmedInFormXII: false,
  })

  const [currentPage, setCurrentPage] = useState<'documents' | 'md' | 'review'>('documents')

  const steps = buildOnboardingSteps('secretary', 4, dict)

  const totalDocs = DOCUMENT_TYPES.length
  const uploadedCount = Object.values(uploadedDocs).filter(Boolean).length

  const handleFileUpload = (docType: DocumentType) => {
    // Simulate file upload
    setUploadedDocs({ ...uploadedDocs, [docType]: true })
  }

  const handleSubmit = () => {
    sessionStorage.setItem('secretary_onboarding_step4', JSON.stringify({
      uploadedDocs,
      mdDetails,
    }))
    router.push('/onboarding/secretary/step5')
  }

  if (currentPage === 'documents') {
    return (
      <OnboardingLayout steps={steps} currentStep={4} role="secretary">
        <div className="bg-white">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {dict.common.back}
          </button>

          <div className="mb-8">
            <div className="text-sm font-semibold text-orange-700 mb-2">
              {stepOf(4, ONBOARDING_TOTAL_STEPS)}
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-3">
              {p.title}
            </h1>
            <p className="text-base text-slate-600">
              {format(p.intro, { count: totalDocs })}
            </p>
          </div>

          <div className="space-y-6">
            {/* Progress Bar */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-green-800">
                  {format(p.progress, { uploaded: uploadedCount, total: totalDocs })}
                </span>
                <span className="text-xs text-slate-600">
                  {p.fileRules}
                </span>
              </div>
              <div className="w-full bg-green-200 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full transition-all"
                  style={{ width: `${(uploadedCount / totalDocs) * 100}%` }}
                />
              </div>
            </div>

            {/* Document Upload Cards */}
            <div className="grid grid-cols-2 gap-4">
              {DOCUMENT_TYPES.map((docType, index) => {
                const doc = dict.onboarding.documents[docType]
                const isUploaded = uploadedDocs[docType]

                return (
                  <div
                    key={docType}
                    className={`border-2 rounded-xl p-5 transition-all ${
                      isUploaded
                        ? 'border-green-300 bg-green-50'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="text-sm font-semibold text-slate-900">
                        {number(index + 1)}
                      </div>
                      {isUploaded && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                          <Check className="w-3.5 h-3.5" />
                          {p.uploaded}
                        </div>
                      )}
                    </div>

                    <h3 className="font-semibold text-slate-900 mb-1">
                      {doc.label}
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                      {doc.description}
                      {docType === 'boardResolution' && (
                        <>
                          {' · '}
                          <a href="#" className="text-blue-600 hover:underline">
                            {p.useTemplate}
                          </a>
                        </>
                      )}
                    </p>

                    {isUploaded ? (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-600 truncate">
                          document_{docType}.pdf
                        </span>
                        <button className="text-xs text-blue-600 hover:underline font-medium">
                          {p.replace}
                        </button>
                      </div>
                    ) : (
                      <label className="block">
                        <input
                          type="file"
                          className="sr-only"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={() => handleFileUpload(docType)}
                        />
                        <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors">
                          <Upload className="w-4 h-4" />
                          <span className="text-sm font-semibold">{p.upload}</span>
                        </div>
                      </label>
                    )}
                  </div>
                )
              })}
            </div>

            <Button
              onClick={() => setCurrentPage('md')}
              disabled={uploadedCount < totalDocs}
              fullWidth
            >
              {p.docsSubmit}
            </Button>
          </div>
        </div>
      </OnboardingLayout>
    )
  }

  if (currentPage === 'md') {
    return (
      <OnboardingLayout steps={steps} currentStep={4} role="secretary">
        <div className="bg-white">
          <button
            onClick={() => setCurrentPage('documents')}
            className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {dict.common.back}
          </button>

          <div className="mb-8">
            <div className="text-sm font-semibold text-orange-700 mb-2">
              {stepOf(4, ONBOARDING_TOTAL_STEPS)}
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-3">
              {p.mdTitle}
            </h1>
            <p className="text-base text-slate-600">
              {p.mdIntro}
            </p>
          </div>

          <div className="space-y-6">
            <FormInput
              label={p.mdName}
              type="text"
              value={mdDetails.fullName}
              onChange={(e) => setMdDetails({ ...mdDetails, fullName: e.target.value })}
              placeholder="Maraj Hossain"
              required
            />

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">
                  {p.mdMobile}
                </label>
                <div className="flex gap-2">
                  <div className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 text-center font-medium">
                    +880
                  </div>
                  <input
                    type="tel"
                    value={mdDetails.mobileNumber}
                    onChange={(e) => setMdDetails({ ...mdDetails, mobileNumber: e.target.value })}
                    className="flex-1 px-4 py-2.5 text-base border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="17XX-XXX X12"
                    required
                  />
                </div>
                <p className="text-xs text-slate-500">
                  {p.mdMobileHelp}
                </p>
              </div>

              <FormInput
                label={p.mdEmail}
                type="email"
                value={mdDetails.email}
                onChange={(e) => setMdDetails({ ...mdDetails, email: e.target.value })}
                placeholder="md@company.com"
              />
            </div>

            <label className="flex items-start gap-3 cursor-pointer p-4 border-2 border-blue-200 rounded-lg bg-blue-50">
              <input
                type="checkbox"
                checked={mdDetails.confirmedInFormXII}
                onChange={(e) => setMdDetails({ ...mdDetails, confirmedInFormXII: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-900">
                {p.mdConfirm}
              </span>
            </label>

            <Button
              onClick={() => setCurrentPage('review')}
              disabled={!mdDetails.fullName || !mdDetails.mobileNumber || !mdDetails.confirmedInFormXII}
              fullWidth
            >
              {p.mdSubmit}
            </Button>
          </div>
        </div>
      </OnboardingLayout>
    )
  }

  // Review page
  return (
    <OnboardingLayout steps={steps} currentStep={4} role="secretary">
      <div className="bg-white">
        <button
          onClick={() => setCurrentPage('md')}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {dict.common.back}
        </button>

        <div className="mb-8">
          <div className="text-sm font-semibold text-orange-700 mb-2">
            {stepOf(4, ONBOARDING_TOTAL_STEPS)}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            {p.reviewTitle}
          </h1>
          <p className="text-base text-slate-600">
            {p.reviewIntro}
          </p>
        </div>

        <div className="space-y-6">
          {/* Company Details */}
          <div className="border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">{p.company}</h2>
              <button className="text-sm text-blue-600 hover:underline font-semibold">
                {dict.common.edit}
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">{p.name}</span>
                <span className="font-medium">Ithoria International Limited</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{p.rjscNumber}</span>
                <span className="font-medium">C-172846/2021</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{p.type}</span>
                <span className="font-medium">{dict.companyTypes.private}</span>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">{p.documents}</h2>
              <button className="text-sm text-blue-600 hover:underline font-semibold">
                {dict.common.edit}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {DOCUMENT_TYPES.map((docType) => (
                <div key={docType} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-600" />
                  <span>{dict.onboarding.documents[docType].label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* MD Details */}
          <div className="border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">{dict.roles.md}</h2>
              <button className="text-sm text-blue-600 hover:underline font-semibold">
                {dict.common.edit}
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">{p.name}</span>
                <span className="font-medium">{mdDetails.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{p.mobile}</span>
                <span className="font-medium">+880 {mdDetails.mobileNumber}</span>
              </div>
              {mdDetails.email && (
                <div className="flex justify-between">
                  <span className="text-slate-600">{p.email}</span>
                  <span className="font-medium">{mdDetails.email}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                {p.directorsNotice}
              </p>
            </div>
          </div>

          <label className="flex items-start gap-3 cursor-pointer p-4 border-2 border-blue-200 rounded-lg">
            <input
              type="checkbox"
              className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
              required
            />
            <span className="text-sm text-slate-700">
              {p.declaration}
            </span>
          </label>

          <Button onClick={handleSubmit} fullWidth>
            {p.reviewSubmit}
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  )
}
