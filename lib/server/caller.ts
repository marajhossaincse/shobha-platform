import 'server-only'

import { createClient } from '@/lib/supabase/server'
import type { AdminClient } from './supabase/admin'

/** The signed-in person making a request, as the server sees them. */
export type Caller = {
  userId: string
  email: string
  emailConfirmed: boolean
  isStaff: boolean
}

/**
 * Reads the session from the request cookies and checks it with Supabase Auth
 * (getUser contacts the Auth server; it does not trust the cookie alone).
 * Returns null when nobody is signed in.
 */
export async function getCaller(db: AdminClient): Promise<Caller | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user?.email) return null

  const { data: profile, error: profileError } = await db
    .from('users')
    .select('is_staff')
    .eq('id', data.user.id)
    .maybeSingle()
  if (profileError) throw profileError

  return {
    userId: data.user.id,
    email: data.user.email.toLowerCase(),
    emailConfirmed: Boolean(data.user.email_confirmed_at),
    isStaff: profile?.is_staff ?? false,
  }
}
