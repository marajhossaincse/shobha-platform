import 'server-only'

import type { AdminClient } from '../supabase/admin'
import { signupRole } from './application'
import { getStatus } from './status'

/**
 * Where a signed-in person belongs: their dashboard once the company is live,
 * otherwise the onboarding page for where their application stands.
 * `linkPath` finds an emailed link they still have to answer.
 */
export async function homePath(
  db: AdminClient,
  userId: string,
  linkPath: (role: 'md' | 'secretary') => Promise<string | null> = async () => null
): Promise<string> {
  const status = await getStatus(db, userId)
  if (status?.state === 'approved') return `/${status.role}`

  const role = status?.role ?? (await signupRole(db, userId))
  if (!role) return '/onboarding'

  const open = status && status.state !== 'rejected' && status.state !== 'withdrawn'
  if (!open) {
    const link = await linkPath(role)
    if (link) return link
  }
  // Step 5 sends drafts on to the step that is still to do.
  return `/onboarding/${role}/${status ? 'step5' : 'step3'}`
}
