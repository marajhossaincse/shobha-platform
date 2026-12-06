import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/SiteHeader'

type AuthShellProps = {
  title?: ReactNode
  subtitle?: ReactNode
  children: ReactNode
}

/** Page frame for sign-in, sign-up and invitation pages, in the onboarding style. */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <SiteHeader />
      <main className="max-w-md mx-auto px-6 py-16">
        {(title || subtitle) && (
          <div className="mb-8">
            {title && <h1 className="text-3xl font-bold text-slate-900 mb-3">{title}</h1>}
            {subtitle && <p className="text-base text-slate-600">{subtitle}</p>}
          </div>
        )}
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">{children}</div>
      </main>
    </div>
  )
}

export function AuthError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4">
      <p className="text-sm text-red-700">{children}</p>
    </div>
  )
}

export function AuthSpinner({ label }: { label: ReactNode }) {
  return (
    <div className="flex flex-col items-center py-8" role="status">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      <p className="mt-4 text-slate-600">{label}</p>
    </div>
  )
}
