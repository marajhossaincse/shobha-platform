import 'server-only'

import type { Database } from '@/lib/types/database.types'
import type { Caller } from '../caller'
import type { AdminClient } from '../supabase/admin'
import type { Actor, CompanyRole } from './permissions'
import { OPEN_STATES, type ApplicationRow } from './state'

type CompanyRow = Database['public']['Tables']['companies']['Row']

export type CurrentApplication = {
  application: ApplicationRow
  company: CompanyRow
  role: CompanyRole
}

/**
 * The open application the caller is part of (as starter or invited member),
 * with its company and the caller's role in it. Null if there is none.
 */
export async function getCurrentApplication(
  db: AdminClient,
  userId: string
): Promise<CurrentApplication | null> {
  const { data: memberships, error } = await db
    .from('company_members')
    .select('company_id, role')
    .eq('user_id', userId)
    .neq('status', 'revoked')
  if (error) throw error
  const roles = new Map(
    (memberships ?? [])
      .filter((m) => m.role === 'md' || m.role === 'secretary')
      .map((m) => [m.company_id, m.role as CompanyRole])
  )
  if (roles.size === 0) return null

  const { data: application, error: appError } = await db
    .from('onboarding_applications')
    .select('*, company:companies!inner(*)')
    .in('company_id', [...roles.keys()])
    .in('state', [...OPEN_STATES])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (appError) throw appError
  if (!application) return null

  const { company, ...row } = application
  return { application: row, company, role: roles.get(row.company_id)! }
}

export function actorFor(caller: Caller, current: CurrentApplication | null): Actor {
  return { isStaff: caller.isStaff, memberRole: current?.role ?? null }
}

/** The role chosen at sign-up (users.role), as an onboarding role. */
export async function signupRole(db: AdminClient, userId: string): Promise<CompanyRole | null> {
  const { data, error } = await db.from('users').select('role').eq('id', userId).maybeSingle()
  if (error) throw error
  return data?.role === 'md' || data?.role === 'secretary' ? data.role : null
}
