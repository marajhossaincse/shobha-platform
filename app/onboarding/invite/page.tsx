import { InvitationStep } from '@/components/onboarding/InvitationStep'
import { getCaller } from '@/lib/server/caller'
import { getInviteToken } from '@/lib/server/onboarding/invite-cookie'
import { previewInvitation } from '@/lib/server/onboarding/invitations'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { connection } from 'next/server'

// Reads the session and the invitation cookie, so this page renders per request.
export const instant = false

export default async function InvitePage() {
  // Per request: reads the clock and the session (cacheComponents needs this said first).
  await connection()
  const db = getAdminClient()
  const caller = await getCaller(db)
  const token = await getInviteToken()
  const preview = await previewInvitation(db, caller, token, new Date())
  return <InvitationStep preview={preview} signedInEmail={caller?.email ?? null} hasCookie={token !== null} />
}
