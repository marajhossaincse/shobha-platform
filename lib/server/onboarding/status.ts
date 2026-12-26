import 'server-only'

import { PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { writeAudit } from '../audit'
import type { Caller } from '../caller'
import type { ServiceDeps } from '../deps'
import { fail, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import { actorFor, getCurrentApplication } from './application'
import { MAX_SENDS, RESEND_GAP_SECONDS } from './invitations'
import { authorise, type CompanyRole } from './permissions'
import { transition, type ApplicationState } from './state'

// Step 5: where the application stands, for the Secretary and the MD.

export type PendingLink = {
  kind: 'md_confirmation' | 'secretary_invite'
  name: string
  email: string
  lastSentAt: string
  expiresAt: string
  /** When it can be sent again; null once the most sends are used. */
  nextSendAt: string | null
}

export type OnboardingStatus = {
  role: CompanyRole
  state: ApplicationState
  startedBy: CompanyRole
  companyName: string
  createdAt: string
  submittedAt: string | null
  mdConfirmedAt: string | null
  reviewNote: string | null
  /** Who closed it, for rejected and withdrawn applications. */
  closedBy: 'md' | 'shobha' | 'applicant' | null
  md: { name: string; email: string; phone: string | null } | null
  secretary: { name: string; email: string } | null
  documentCount: number
  /** The link still out that this person can resend: theirs to chase. */
  pendingLink: PendingLink | null
}

/** The caller's latest application, open or closed, as their step 5 shows it. */
export async function getStatus(db: AdminClient, userId: string): Promise<OnboardingStatus | null> {
  const { data: memberships, error } = await db
    .from('company_members')
    .select('company_id, role')
    .eq('user_id', userId)
    .neq('status', 'revoked')
    .in('role', ['md', 'secretary'])
  if (error) throw error
  if (!memberships.length) return null
  const roles = new Map(memberships.map((m) => [m.company_id, m.role as CompanyRole]))

  const { data: app, error: appError } = await db
    .from('onboarding_applications')
    .select('*, company:companies!inner(name)')
    .in('company_id', [...roles.keys()])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (appError) throw appError
  if (!app) return null
  const role = roles.get(app.company_id)!

  const [secretaryMember, documents, links] = await Promise.all([
    db
      .from('company_members')
      .select('user:users!company_members_user_id_fkey(full_name, email)')
      .eq('company_id', app.company_id)
      .eq('role', 'secretary')
      .neq('status', 'revoked')
      .maybeSingle(),
    db
      .from('documents')
      .select('id', { count: 'exact', head: true })
      .eq('application_id', app.id)
      .in('document_type', [...PACK_DOCUMENT_TYPES]),
    db
      .from('invitations')
      .select('kind, full_name, email, last_sent_at, send_count, expires_at')
      .eq('application_id', app.id)
      .is('accepted_at', null)
      .is('revoked_at', null),
  ])
  if (secretaryMember.error) throw secretaryMember.error
  if (documents.error) throw documents.error
  if (links.error) throw links.error

  // The Secretary chases the MD's link; the MD chases the Secretary's invitation.
  const chaseKind = role === 'secretary' ? 'md_confirmation' : 'secretary_invite'
  const link = links.data.find((l) => l.kind === chaseKind)
  const invitedSecretary = links.data.find((l) => l.kind === 'secretary_invite')

  let closedBy: OnboardingStatus['closedBy'] = null
  if (app.state === 'withdrawn') closedBy = 'applicant'
  // SHOBHA reviews only after the MD confirms, so an unconfirmed rejection is the MD's.
  if (app.state === 'rejected') closedBy = app.md_confirmed_at ? 'shobha' : 'md'

  const secretaryUser = secretaryMember.data?.user
  return {
    role,
    state: app.state,
    startedBy: app.started_by_role as CompanyRole,
    companyName: app.company.name,
    createdAt: app.created_at,
    submittedAt: app.submitted_at,
    mdConfirmedAt: app.md_confirmed_at,
    reviewNote: app.review_note,
    closedBy,
    md: app.md_full_name && app.md_email ? { name: app.md_full_name, email: app.md_email, phone: app.md_phone } : null,
    secretary: secretaryUser
      ? { name: secretaryUser.full_name, email: secretaryUser.email }
      : invitedSecretary
        ? { name: invitedSecretary.full_name ?? '', email: invitedSecretary.email }
        : null,
    documentCount: documents.count ?? 0,
    pendingLink: link
      ? {
          kind: link.kind,
          name: link.full_name ?? '',
          email: link.email,
          lastSentAt: link.last_sent_at,
          expiresAt: link.expires_at,
          nextSendAt:
            link.send_count >= MAX_SENDS
              ? null
              : new Date(new Date(link.last_sent_at).getTime() + RESEND_GAP_SECONDS * 1000).toISOString(),
        }
      : null,
  }
}

/**
 * Either applicant stops an open application. A database trigger then
 * releases the company's registration number and cancels any links still out.
 */
export async function withdrawApplication(
  deps: Pick<ServiceDeps, 'db' | 'now'>,
  caller: Caller | null
): Promise<ServiceResult<void>> {
  const { db } = deps
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const denied = authorise('withdraw', actorFor(caller, current), current.application.state)
  if (denied) return fail(denied)

  const moved = transition({ application: current.application, event: 'withdraw', actorId: caller.userId, now: deps.now() })
  if (!moved.ok) return fail(moved.code)
  const { data, error } = await db
    .from('onboarding_applications')
    .update(moved.patch)
    .eq('id', current.application.id)
    .eq('state', current.application.state)
    .select('id')
  if (error) throw error
  if (data.length === 0) return fail('invalid_state')

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: current.company.id,
    action: 'onboarding.withdrawn',
    table: 'onboarding_applications',
    recordId: current.application.id,
    details: { from: current.application.state },
  })
  return ok(undefined)
}
