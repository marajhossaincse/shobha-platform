import 'server-only'

import { redirect } from 'next/navigation'
import { StatusStep } from '@/components/onboarding/StatusStep'
import { getCaller } from '@/lib/server/caller'
import { getStatus } from '@/lib/server/onboarding/status'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { connection } from 'next/server'

/** Server part of step 5: where the caller's latest application stands. */
export async function StatusStepPage({ role }: { role: 'secretary' | 'md' }) {
  // Per request: reads the session (cacheComponents needs this said first).
  await connection()
  const db = getAdminClient()
  const caller = await getCaller(db)
  if (!caller?.emailConfirmed) redirect(`/onboarding/${role}/step1`)

  const status = await getStatus(db, caller.userId)
  if (!status) redirect(`/onboarding/${role}/step3`)
  if (status.role !== role) redirect(`/onboarding/${status.role}/step5`)

  // Nothing to wait for yet: back to the step that is still to do.
  if (status.state === 'draft' && role === 'secretary') redirect('/onboarding/secretary/step4')
  if (status.state === 'draft' && role === 'md' && !status.pendingLink && !status.mdConfirmedAt) {
    redirect('/onboarding/md/step4')
  }

  return <StatusStep status={status} />
}
