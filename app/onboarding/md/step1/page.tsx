import { AccountStep } from '@/components/onboarding/AccountStep'
import { mdConfirmCookie } from '@/lib/server/onboarding/invite-cookie'
import { previewMdConfirmation } from '@/lib/server/onboarding/md-confirmation'
import { getAdminClient } from '@/lib/server/supabase/admin'

// Reads the confirmation cookie, so this page renders per request.
export const instant = false

export default async function Step1() {
  // An MD asked to confirm a Secretary signs up with the address the link went to.
  const token = await mdConfirmCookie.get()
  const request = token ? await previewMdConfirmation(getAdminClient(), null, token, new Date()) : null
  return <AccountStep role="md" initialEmail={request?.status === 'valid' ? request.email : ''} />
}
