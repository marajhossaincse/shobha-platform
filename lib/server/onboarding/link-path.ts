import 'server-only'

import type { AdminClient } from '../supabase/admin'
import { getInviteToken, mdConfirmCookie } from './invite-cookie'
import { previewInvitation } from './invitations'
import { previewMdConfirmation } from './md-confirmation'
import type { CompanyRole } from './permissions'

/**
 * The page for an emailed link this visitor opened earlier, if it can still be
 * used: an invited Secretary joins the MD's company, and an MD asked to
 * confirm a Secretary confirms. Null when there is none.
 */
export async function usableLinkPath(db: AdminClient, role: CompanyRole): Promise<string | null> {
  if (role === 'secretary') {
    const token = await getInviteToken()
    const usable = token && (await previewInvitation(db, null, token, new Date())).status === 'valid'
    return usable ? '/onboarding/invite' : null
  }
  const token = await mdConfirmCookie.get()
  const usable = token && (await previewMdConfirmation(db, null, token, new Date())).status === 'valid'
  return usable ? '/onboarding/md/confirm' : null
}
