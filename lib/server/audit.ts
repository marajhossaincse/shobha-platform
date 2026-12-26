import 'server-only'

import type { Json } from '@/lib/types/database.types'
import type { AdminClient } from './supabase/admin'

/**
 * Records who did what. Database triggers already keep row history, but rows
 * written with the service role have no user on them; this entry names the
 * person the service acted for.
 *
 * Keep `details` free of secrets and document contents: IDs, states and
 * reasons only.
 */
export async function writeAudit(
  db: AdminClient,
  entry: {
    actorId: string | null
    companyId: string | null
    action: string
    table: string
    recordId?: string | null
    details?: Record<string, Json>
  }
): Promise<void> {
  const { error } = await db.from('audit_logs').insert({
    user_id: entry.actorId,
    actor_is_service: true,
    company_id: entry.companyId,
    action: entry.action,
    table_name: entry.table,
    record_id: entry.recordId ?? null,
    new_values: entry.details ?? null,
  })
  if (error) throw error
}
