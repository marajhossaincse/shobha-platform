import { AccountStep } from '@/components/onboarding/AccountStep'
import { getInviteToken } from '@/lib/server/onboarding/invite-cookie'
import { previewInvitation } from '@/lib/server/onboarding/invitations'
import { getAdminClient } from '@/lib/server/supabase/admin'

// Reads the invitation cookie, so this page renders per request.
export const instant = false

export default async function Step1() {
  // An invited Secretary signs up with the address the invitation went to.
  const token = await getInviteToken()
  const invite = token ? await previewInvitation(getAdminClient(), null, token, new Date()) : null
  return <AccountStep role="secretary" initialEmail={invite?.status === 'valid' ? invite.email : ''} />
}
