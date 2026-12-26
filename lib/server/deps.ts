import 'server-only'

import { SupabaseDocumentStore, type DocumentStore } from './adapters/document-store'
import { mailerFromEnv, type Mailer } from './adapters/mailer'
import { smsSenderFromEnv, type SmsSender } from './adapters/sms'
import { getAdminClient, type AdminClient } from './supabase/admin'

/**
 * Everything a service needs from the outside world. Services take this as an
 * argument so tests can pass in-memory versions.
 */
export type ServiceDeps = {
  db: AdminClient
  mailer: Mailer
  sms: SmsSender
  documents: DocumentStore
  now: () => Date
  /** Base URL for links in emails, without a trailing slash. */
  appUrl: string
}

let cached: ServiceDeps | undefined

export function getDeps(): ServiceDeps {
  if (cached) return cached

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/+$/, '')
  if (!appUrl && process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_APP_URL must be set in production')
  }

  const db = getAdminClient()
  cached = {
    db,
    mailer: mailerFromEnv(),
    sms: smsSenderFromEnv(),
    documents: new SupabaseDocumentStore(db),
    now: () => new Date(),
    appUrl: appUrl || 'http://localhost:3000',
  }
  return cached
}
