import { MdConfirmStep } from '@/components/onboarding/MdConfirmStep'
import { getCaller } from '@/lib/server/caller'
import { mdConfirmCookie } from '@/lib/server/onboarding/invite-cookie'
import { previewMdConfirmation } from '@/lib/server/onboarding/md-confirmation'
import { getAdminClient } from '@/lib/server/supabase/admin'

// Reads the session and the confirmation cookie, so this page renders per request.
export const instant = false

export default async function MdConfirmPage() {
  const db = getAdminClient()
  const caller = await getCaller(db)
  const token = await mdConfirmCookie.get()
  const preview = await previewMdConfirmation(db, caller, token, new Date())
  return <MdConfirmStep preview={preview} signedInEmail={caller?.email ?? null} hasCookie={token !== null} />
}
