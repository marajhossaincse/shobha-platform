import 'server-only'

import { redirect } from 'next/navigation'
import { CompanyStep, type CompanyFormValues } from '@/components/onboarding/CompanyStep'
import { getCaller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { getInviteToken, mdConfirmCookie } from '@/lib/server/onboarding/invite-cookie'
import { previewInvitation } from '@/lib/server/onboarding/invitations'
import { previewMdConfirmation } from '@/lib/server/onboarding/md-confirmation'
import { EDITABLE_STATES } from '@/lib/server/onboarding/state'
import { getAdminClient } from '@/lib/server/supabase/admin'

/** Server part of step 3: loads the company the caller already added, if any. */
export async function CompanyStepPage({ role }: { role: 'secretary' | 'md' }) {
  const db = getAdminClient()
  const caller = await getCaller(db)
  if (!caller?.emailConfirmed) redirect(`/onboarding/${role}/step1`)

  const current = await getCurrentApplication(db, caller.userId)
  // Someone who came from a still-usable emailed link goes back to it instead
  // of adding a company: an invited Secretary joins the MD's company, and an
  // MD asked to confirm a Secretary confirms.
  if (!current && role === 'secretary') {
    const token = await getInviteToken()
    if (token && (await previewInvitation(db, null, token, new Date())).status === 'valid') {
      redirect('/onboarding/invite')
    }
  }
  if (!current && role === 'md') {
    const token = await mdConfirmCookie.get()
    if (token && (await previewMdConfirmation(db, null, token, new Date())).status === 'valid') {
      redirect('/onboarding/md/confirm')
    }
  }
  if (current && current.role !== role) redirect(`/onboarding/${current.role}/step3`)
  // Submitted applications can no longer be edited here.
  if (current && !EDITABLE_STATES.includes(current.application.state)) {
    redirect(`/onboarding/${role}/step5`)
  }

  const initial: CompanyFormValues | null = current
    ? {
        name: current.company.name,
        registrationNumber: current.company.registration_number,
        incorporationDate: current.company.incorporation_date,
        companyType: current.company.company_type === 'public' ? 'public' : 'private',
        registeredAddress: current.company.registered_address,
      }
    : null

  return <CompanyStep role={role} initial={initial} />
}
