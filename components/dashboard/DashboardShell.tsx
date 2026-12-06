import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/SiteHeader'
import type { Dictionary } from '@/lib/i18n/dictionaries'
import { labelFor } from '@/lib/i18n/format'

// Role colours follow the landing page cards: Secretary blue ("Runs it"),
// MD green ("Approves").
const roleBadgeClasses = {
  secretary: 'bg-blue-100 text-blue-700',
  md: 'bg-green-100 text-green-700',
} as const

type DashboardShellProps = {
  role: keyof typeof roleBadgeClasses
  userName?: string | null
  dict: Dictionary
  children: ReactNode
}

/** Page frame for the signed-in dashboards, in the onboarding style. */
export function DashboardShell({ role, userName, dict, children }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <SiteHeader>
        {userName && <span className="text-sm font-medium text-slate-700">{userName}</span>}
        <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${roleBadgeClasses[role]}`}>
          {dict.roles[role]}
        </span>
        <form action="/auth/signout" method="post">
          <button className="text-sm text-blue-600 hover:text-blue-700 font-semibold">
            {dict.common.signOut}
          </button>
        </form>
      </SiteHeader>
      <main className="max-w-5xl mx-auto px-6 py-12 space-y-6">{children}</main>
    </div>
  )
}

export function DashboardCard({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      {title && <h2 className="text-lg font-semibold text-slate-900 mb-4">{title}</h2>}
      {children}
    </section>
  )
}

type Company = {
  name?: string | null
  registration_number?: string | null
  status?: string | null
} | null | undefined

export function CompanyInfo({ company, dict }: { company: Company; dict: Dictionary }) {
  const d = dict.dashboard
  return (
    <div>
      <h3 className="font-semibold text-slate-900 mb-3">{d.companyInfo}</h3>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-slate-600">{d.companyName}</dt>
          <dd className="mt-1 text-sm font-medium text-slate-900">
            {company?.name || dict.common.notSet}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-slate-600">{d.registrationNumber}</dt>
          <dd className="mt-1 text-sm font-medium text-slate-900">
            {company?.registration_number || dict.common.notSet}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-slate-600">{d.status}</dt>
          <dd className="mt-1">
            <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-100 text-orange-800">
              {labelFor(dict.companyStatus, company?.status, dict.companyStatus.draft)}
            </span>
          </dd>
        </div>
      </dl>
    </div>
  )
}
