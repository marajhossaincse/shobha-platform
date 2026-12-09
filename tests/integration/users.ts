// Server-side test setup (service role). Not for Playwright: it loads server-only code.
import type { Caller } from '@/lib/server/caller'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { uniqueEmail } from './helpers'

/** A confirmed user who finished steps 1-2, as the server would see them. */
export async function confirmedUser(
  role: 'secretary' | 'md',
  extra: { phone?: string } = {}
): Promise<Caller> {
  const db = getAdminClient()
  const email = uniqueEmail(`co-${role}`)
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: 'Strong-Pass-2026',
    email_confirm: true,
  })
  if (error) throw error
  const { error: profileError } = await db.from('users').insert({
    id: data.user.id,
    email,
    full_name: 'Test Person',
    role,
    account_status: 'active',
    phone: extra.phone ?? null,
  })
  if (profileError) throw profileError
  return { userId: data.user.id, email, emailConfirmed: true, isStaff: false }
}
