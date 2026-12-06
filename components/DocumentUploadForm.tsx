'use client'

import { useState } from 'react'
import { uploadDocumentAction } from '@/app/secretary/actions/upload-document'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ErrorLike } from '@/lib/i18n/translator'

// Labels come from the dictionary (uploadForm.types).
const DOCUMENT_TYPES = ['memorandum', 'articles', 'form_ix', 'form_xii', 'other'] as const

// Stored as a key or an error, not text, so it follows the current language.
type Message =
  | { type: 'success'; key: 'success' }
  | { type: 'error'; key: 'missing' | 'badType' | 'tooLarge' }
  | { type: 'error'; key?: undefined; error: ErrorLike }

export default function DocumentUploadForm({
  companyId,
  uploadedBy,
}: {
  companyId: string
  uploadedBy: string
}) {
  const { dict, format, error: errorText } = useI18n()
  const t = dict.uploadForm
  const [file, setFile] = useState<File | null>(null)
  const [documentType, setDocumentType] = useState('')
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)

  const messageText = (value: Message) =>
    value.key ? t[value.key] : errorText(value.error, t.failed)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setMessage(null)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!file || !documentType) {
      setMessage({ type: 'error', key: 'missing' })
      return
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
    if (!allowedTypes.includes(file.type)) {
      setMessage({ type: 'error', key: 'badType' })
      return
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: 'error', key: 'tooLarge' })
      return
    }

    setUploading(true)
    setMessage(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('documentType', documentType)
      formData.append('companyId', companyId)
      formData.append('uploadedBy', uploadedBy)

      const result = await uploadDocumentAction(formData)

      if (!result.success) {
        throw Object.assign(new Error(result.error), { code: result.code })
      }

      setMessage({ type: 'success', key: 'success' })
      setFile(null)
      setDocumentType('')

      // Reset file input
      const fileInput = document.getElementById('file-upload') as HTMLInputElement
      if (fileInput) fileInput.value = ''

      // Reload page to show new document
      setTimeout(() => {
        window.location.reload()
      }, 2000)
    } catch (err: any) {
      setMessage({ type: 'error', error: { code: err?.code, message: err?.message } })
    } finally {
      setUploading(false)
    }
  }

  return (
    <form onSubmit={handleUpload} className="space-y-4">
      <div>
        <label htmlFor="document-type" className="block text-sm font-medium text-slate-700 mb-1">
          {t.documentType}
        </label>
        <select
          id="document-type"
          value={documentType}
          onChange={(e) => setDocumentType(e.target.value)}
          required
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">{t.selectType}</option>
          {DOCUMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t.types[type]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="file-upload" className="block text-sm font-medium text-slate-700 mb-1">
          {t.file}
        </label>
        <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-lg hover:border-blue-300 transition-colors">
          <div className="space-y-1 text-center">
            <svg
              className="mx-auto h-12 w-12 text-slate-400"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="flex text-sm text-slate-600">
              <label
                htmlFor="file-upload"
                className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-700 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
              >
                <span>{t.chooseFile}</span>
                <input
                  id="file-upload"
                  name="file-upload"
                  type="file"
                  className="sr-only"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                />
              </label>
              <p className="pl-1">{t.dragDrop}</p>
            </div>
            <p className="text-xs text-slate-500">{t.fileRules}</p>
            {file && (
              <p className="text-sm text-slate-700 font-medium mt-2">
                {format(t.selected, { name: file.name })}
              </p>
            )}
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-lg p-4 ${
            message.type === 'success' ? 'bg-green-50' : 'bg-red-50'
          }`}
        >
          <p
            className={`text-sm ${
              message.type === 'success' ? 'text-green-800' : 'text-red-800'
            }`}
          >
            {messageText(message)}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={uploading || !file || !documentType}
        className="w-full px-4 py-2 bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {uploading ? t.submitting : t.submit}
      </button>
    </form>
  )
}
