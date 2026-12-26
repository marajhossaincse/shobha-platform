import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { getCaller } from '@/lib/server/caller'
import { homePath } from '@/lib/server/onboarding/home'
import { usableLinkPath } from '@/lib/server/onboarding/link-path'
import { getAdminClient } from '@/lib/server/supabase/admin'

export const instant = false

/** Shows nothing itself: sends a signed-in person to where they belong. */
export default async function DashboardRedirect() {
  // Per request: reads the clock and the session (cacheComponents needs this said first).
  await connection()
  const db = getAdminClient()
  const caller = await getCaller(db)
  if (!caller?.emailConfirmed) redirect('/onboarding')
  redirect(await homePath(db, caller.userId, (role) => usableLinkPath(db, role)))
}
