import 'server-only'

import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { CompanyStep, type CompanyFormValues } from '@/components/onboarding/CompanyStep'
import { getCaller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { getInviteToken, mdConfirmCookie } from '@/lib/server/onboarding/invite-cookie'
import { previewInvitation } from '@/lib/server/onboarding/invitations'
import { previewMdConfirmation } from '@/lib/server/onboarding/md-confirmation'
import { EDITABLE_STATES } from '@/lib/server/onboarding/state'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { connection } from 'next/server'

/** Server part of step 3: loads the company the caller already added, if any. */
export async function CompanyStepPage({ role }: { role: 'secretary' | 'md' }) {
  // Per request: reads the clock and the session (cacheComponents needs this said first).
  await connection()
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

  // Next keeps a visited page's client state when you navigate back to it.
  // A new key per server render starts the form from what the server knows
  // now (after withdrawing, for example, not the old search and details).
  return <CompanyStep key={randomUUID()} role={role} initial={initial} />
}
