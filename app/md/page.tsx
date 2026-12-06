import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import InviteSecretaryForm from '@/components/InviteSecretaryForm'
import { CompanyInfo, DashboardCard, DashboardShell } from '@/components/dashboard/DashboardShell'
import { getTranslator } from '@/lib/i18n/server'

export const instant = false

export default async function MDDashboard() {
  const supabase = await createClient()
  const { dict } = await getTranslator()
  const d = dict.dashboard

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get user profile and company data
  const { data: userProfile, error: profileError } = await supabase
    .from('users')
    .select(`
      *,
      company:companies(*)
    `)
    .eq('id', user.id)
    .single() as any

  console.log('User ID:', user.id)
  console.log('User Profile:', userProfile)
  console.log('Profile Error:', profileError)

  return (
    <DashboardShell role="md" userName={userProfile?.full_name} dict={dict}>
      <DashboardCard>
        <h1 className="text-3xl font-bold text-slate-900 mb-6">{d.welcome}</h1>
        <CompanyInfo company={userProfile?.company} dict={dict} />
      </DashboardCard>

      <DashboardCard title={d.md.inviteTitle}>
        <InviteSecretaryForm
          companyId={userProfile?.company_id || ''}
          userId={user.id}
        />
      </DashboardCard>

      <DashboardCard title={d.md.nextSteps}>
        <ul className="list-disc list-inside space-y-2 text-sm text-slate-700">
          {d.md.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      </DashboardCard>
    </DashboardShell>
  )
}
