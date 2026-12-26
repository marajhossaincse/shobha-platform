import 'server-only'

import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { CompanyInfo, DashboardCard, DashboardShell } from '@/components/dashboard/DashboardShell'
import { getTranslator } from '@/lib/i18n/server'
import { getCaller } from '@/lib/server/caller'
import { homePath } from '@/lib/server/onboarding/home'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/** The dashboard of a live company. Anyone else is sent to where they belong. */
export async function DashboardPage({ role }: { role: 'secretary' | 'md' }) {
  // Per request: reads the session (cacheComponents needs this said first).
  await connection()
  const db = getAdminClient()
  const caller = await getCaller(db)
  if (!caller?.emailConfirmed) redirect('/auth/login')
  if ((await homePath(db, caller.userId)) !== `/${role}`) redirect('/dashboard')

  // Read as the signed-in person, so row-level security applies.
  const supabase = await createClient()
  const [{ dict, format }, profile, membership] = await Promise.all([
    getTranslator(),
    supabase.from('users').select('full_name').eq('id', caller.userId).single(),
    supabase
      .from('company_members')
      .select('company:companies!inner(name, registration_number, status)')
      .eq('user_id', caller.userId)
      .eq('role', role)
      .neq('status', 'revoked')
      .is('company.released_at', null)
      .limit(1)
      .maybeSingle(),
  ])
  if (profile.error) throw profile.error
  if (membership.error) throw membership.error
  const d = dict.dashboard

  return (
    <DashboardShell role={role} userName={profile.data.full_name} dict={dict}>
      <DashboardCard>
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          {format(d.welcomeName, { name: profile.data.full_name })}
        </h1>
        <CompanyInfo company={membership.data?.company} dict={dict} />
      </DashboardCard>
      <DashboardCard title={d.nextTitle}>
        <p className="text-sm text-slate-700">{d.nextBody}</p>
      </DashboardCard>
    </DashboardShell>
  )
}
