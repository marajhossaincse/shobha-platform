import 'server-only'

import { redirect } from 'next/navigation'
import { InviteSecretaryStep } from '@/components/onboarding/InviteSecretaryStep'
import { getCaller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { openSecretaryInvitation } from '@/lib/server/onboarding/invitations'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { connection } from 'next/server'

/** Server part of the MD's step 4: the invitation already sent, if any. */
export async function InviteSecretaryStepPage() {
  // Per request: reads the session (cacheComponents needs this said first).
  await connection()
  const db = getAdminClient()
  const caller = await getCaller(db)
  if (!caller?.emailConfirmed) redirect('/onboarding/md/step1')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) redirect('/onboarding/md/step3')
  if (current.role !== 'md') redirect(`/onboarding/${current.role}/step4`)
  // Once the Secretary has accepted, or the pack is in, there is nothing to change here.
  if (current.application.state !== 'draft' || current.application.md_confirmed_at) {
    redirect('/onboarding/md/step5')
  }

  const invite = await openSecretaryInvitation(db, current.application.id)
  return (
    <InviteSecretaryStep
      sent={invite ? { fullName: invite.full_name ?? '', email: invite.email, mobile: invite.phone ?? '' } : null}
    />
  )
}
