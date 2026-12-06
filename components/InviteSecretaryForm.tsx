'use client'

import { useState } from 'react'
import { inviteSecretaryAction } from '@/app/auth/actions/invite-secretary'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { ErrorLike } from '@/lib/i18n/translator'

// Stored as a key or an error, not text, so it follows the current language.
type Message =
  | { type: 'success'; key: 'success' | 'copied' }
  | { type: 'error'; error: ErrorLike }

export default function InviteSecretaryForm({
  companyId,
  userId,
}: {
  companyId: string
  userId: string
}) {
  const { dict, error: errorText } = useI18n()
  const t = dict.inviteForm
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)
    setInviteUrl(null)

    try {
      const result = await inviteSecretaryAction({
        email,
        companyId,
        invitedBy: userId,
      })

      if (!result.success) {
        throw Object.assign(new Error(result.error), { code: result.code })
      }

      setMessage({ type: 'success', key: 'success' })
      setInviteUrl(result.inviteUrl || null)
      setEmail('')
    } catch (err: any) {
      setMessage({ type: 'error', error: { code: err?.code, message: err?.message } })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleInvite} className="flex gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.emailPlaceholder}
          required
          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t.submitting : t.submit}
        </button>
      </form>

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
            {message.type === 'success' ? t[message.key] : errorText(message.error, t.failed)}
          </p>
        </div>
      )}

      {inviteUrl && (
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm font-medium text-blue-900 mb-2">
            {t.shareLink}
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={inviteUrl}
              readOnly
              className="flex-1 px-3 py-2 bg-white border border-blue-200 rounded text-sm text-blue-900"
            />
            <button
              onClick={() => {
                navigator.clipboard.writeText(inviteUrl)
                setMessage({ type: 'success', key: 'copied' })
              }}
              className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              {t.copy}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
