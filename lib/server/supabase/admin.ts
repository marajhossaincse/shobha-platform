import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database.types'

export type AdminClient = SupabaseClient<Database>

let cached: AdminClient | undefined

/**
 * Supabase client with the service role key. It bypasses row-level security,
 * so only services may use it, and only after checking the caller (see
 * lib/server/caller.ts and lib/server/onboarding/permissions.ts).
 */
export function getAdminClient(): AdminClient {
  if (cached) return cached

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Supabase URL or service role key is not configured')
  }

  cached = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return cached
}
