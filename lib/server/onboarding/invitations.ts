import 'server-only'

import {
  differentPerson,
  parseInput,
  secretaryDetailsSchema,
  type FieldErrors,
} from '@/lib/validations/onboarding'
import { writeAudit } from '../audit'
import type { Caller } from '../caller'
import type { ServiceDeps } from '../deps'
import { fail, invalidInput, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import { createToken, hashToken, looksLikeToken, tokenExpiry } from '../tokens'
import { actorFor, getCurrentApplication, signupRole } from './application'
import { secretaryInviteEmail } from './emails'
import { authorise } from './permissions'

// MD-first path. The MD names the Secretary (step 4); the Secretary gets an
// email link, signs up with that address and accepts. Accepting also records
// that the MD chose this Secretary, so no separate MD confirmation is needed.

/** Path of the invitation page; the token goes in the URL fragment. */
export const INVITE_PATH = '/onboarding/invite'

/** Shortest gap between two sends of the same invitation, and most sends. */
export const RESEND_GAP_SECONDS = 60
export const MAX_SENDS = 5

type MailDeps = Pick<ServiceDeps, 'db' | 'mailer' | 'now' | 'appUrl'>

export type SentInvitation = { fullName: string; email: string; phone: string | null; lastSentAt: string }

async function profile(db: AdminClient, userId: string) {
  const { data, error } = await db.from('users').select('full_name, email, phone').eq('id', userId).single()
  if (error) throw error
  return data
}

/** The open (not accepted, not revoked) Secretary invitation, if any. */
export async function openSecretaryInvitation(db: AdminClient, applicationId: string) {
  const { data, error } = await db
    .from('invitations')
    .select('id, full_name, email, phone, last_sent_at, send_count, expires_at')
    .eq('application_id', applicationId)
    .eq('kind', 'secretary_invite')
    .is('accepted_at', null)
    .is('revoked_at', null)
    .maybeSingle()
  if (error) throw error
  return data
}

async function sendInvite(
  deps: MailDeps,
  input: { to: string; secretaryName: string; mdName: string; companyName: string; token: string; expiresAt: Date }
) {
  await deps.mailer.send(
    secretaryInviteEmail({
      to: input.to,
      secretaryName: input.secretaryName,
      mdName: input.mdName,
      companyName: input.companyName,
      link: `${deps.appUrl}${INVITE_PATH}#token=${input.token}`,
      expiresAt: input.expiresAt,
    })
  )
}

export async function inviteSecretary(
  deps: MailDeps,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<void>> {
  const { db } = deps
  const parsed = parseInput(secretaryDetailsSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  if (!caller?.emailConfirmed) return fail('unauthenticated')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const denied = authorise('invite_secretary', actorFor(caller, current), current.application.state)
  if (denied) return fail(denied)
  // Once a Secretary has accepted, the invitation cannot be changed.
  if (current.application.md_confirmed_at) return fail('invalid_state')

  const secretary = parsed.data
  const md = await profile(db, caller.userId)
  const errors: FieldErrors = {}
  if (!differentPerson(caller.email, secretary.email)) errors.email = 'sameAsOwnEmail'
  if (md.phone && md.phone === secretary.mobile) errors.mobile = 'sameAsOwnMobile'
  if (Object.keys(errors).length > 0) return invalidInput(errors)

  const now = deps.now()
  const { token, hash } = createToken()
  const expiresAt = tokenExpiry(now)

  // A new invitation replaces the old one: its link stops working.
  const { error: revokeError } = await db
    .from('invitations')
    .update({ revoked_at: now.toISOString() })
    .eq('application_id', current.application.id)
    .eq('kind', 'secretary_invite')
    .is('accepted_at', null)
    .is('revoked_at', null)
  if (revokeError) throw revokeError

  const { error } = await db.from('invitations').insert({
    kind: 'secretary_invite',
    role: 'secretary',
    company_id: current.company.id,
    application_id: current.application.id,
    invited_by: caller.userId,
    email: secretary.email,
    full_name: secretary.fullName,
    phone: secretary.mobile,
    token_hash: hash,
    expires_at: expiresAt.toISOString(),
    last_sent_at: now.toISOString(),
  })
  if (error) throw error

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: current.company.id,
    action: 'invitation.sent',
    table: 'invitations',
    recordId: current.application.id,
    details: { kind: 'secretary_invite' },
  })

  await sendInvite(deps, {
    to: secretary.email,
    secretaryName: secretary.fullName,
    mdName: md.full_name,
    companyName: current.company.name,
    token,
    expiresAt,
  })
  return ok(undefined)
}

/**
 * Sends the open invitation again. Only the hash is stored, so this makes a
 * new token: the earlier email's link stops working.
 */
export async function resendSecretaryInvitation(
  deps: MailDeps,
  caller: Caller | null
): Promise<ServiceResult<void>> {
  const { db } = deps
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const denied = authorise('resend_invitation', actorFor(caller, current), current.application.state)
  if (denied) return fail(denied)
  if (current.role !== 'md') return fail('forbidden')

  const invite = await openSecretaryInvitation(db, current.application.id)
  if (!invite) return fail('not_found')

  const now = deps.now()
  const since = (now.getTime() - new Date(invite.last_sent_at).getTime()) / 1000
  if (since < RESEND_GAP_SECONDS || invite.send_count >= MAX_SENDS) return fail('rate_limited')

  const { token, hash } = createToken()
  const expiresAt = tokenExpiry(now)
  const { data: updated, error } = await db
    .from('invitations')
    .update({
      token_hash: hash,
      expires_at: expiresAt.toISOString(),
      last_sent_at: now.toISOString(),
      send_count: invite.send_count + 1,
    })
    .eq('id', invite.id)
    .eq('send_count', invite.send_count) // two clicks at once send once
    .is('accepted_at', null)
    .is('revoked_at', null)
    .select('id')
  if (error) throw error
  if (updated.length === 0) return fail('rate_limited')

  const md = await profile(db, caller.userId)
  await writeAudit(db, {
    actorId: caller.userId,
    companyId: current.company.id,
    action: 'invitation.resent',
    table: 'invitations',
    recordId: current.application.id,
    details: { kind: 'secretary_invite' },
  })
  await sendInvite(deps, {
    to: invite.email,
    secretaryName: invite.full_name ?? '',
    mdName: md.full_name,
    companyName: current.company.name,
    token,
    expiresAt,
  })
  return ok(undefined)
}

export type InvitationPreview =
  | { status: 'invalid' }
  | { status: 'expired' }
  | {
      status: 'valid'
      companyName: string
      mdName: string
      email: string
      /** For a signed-in visitor: whether they can accept, and if not why. */
      viewer: 'signed_out' | 'can_accept' | 'wrong_email' | 'not_secretary' | 'busy'
    }

/** What the invitation page shows. Says nothing useful without a valid token. */
export async function previewInvitation(
  db: AdminClient,
  caller: Caller | null,
  token: string | null,
  now: Date
): Promise<InvitationPreview> {
  if (!looksLikeToken(token)) return { status: 'invalid' }
  const { data, error } = await db
    .from('invitations')
    .select(
      'email, expires_at, accepted_at, revoked_at, invited_by, application:onboarding_applications!inner(state), company:companies!inner(name)'
    )
    .eq('token_hash', hashToken(token))
    .eq('kind', 'secretary_invite')
    .maybeSingle()
  if (error) throw error
  if (!data || data.accepted_at || data.revoked_at || data.application.state !== 'draft') {
    return { status: 'invalid' }
  }
  if (new Date(data.expires_at) <= now) return { status: 'expired' }

  const md = data.invited_by ? await profile(db, data.invited_by) : null
  let viewer: 'signed_out' | 'can_accept' | 'wrong_email' | 'not_secretary' | 'busy' = 'signed_out'
  if (caller?.emailConfirmed) {
    if (!differentPerson(caller.email, data.email)) {
      const role = await signupRole(db, caller.userId)
      if (role !== 'secretary') viewer = 'not_secretary'
      else viewer = (await getCurrentApplication(db, caller.userId)) ? 'busy' : 'can_accept'
    } else {
      viewer = 'wrong_email'
    }
  }
  return { status: 'valid', companyName: data.company.name, mdName: md?.full_name ?? '', email: data.email, viewer }
}

const ACCEPT_ERRORS = {
  invitation_invalid: 'not_found',
  invitation_expired: 'expired',
  email_mismatch: 'forbidden',
  already_in_application: 'conflict',
  invalid_state: 'invalid_state',
} as const

export async function acceptSecretaryInvitation(
  db: AdminClient,
  caller: Caller | null,
  token: string | null
): Promise<ServiceResult<{ applicationId: string }>> {
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  if (!looksLikeToken(token)) return fail('not_found')
  if ((await signupRole(db, caller.userId)) !== 'secretary') return fail('forbidden')

  const { data, error } = await db
    .rpc('accept_secretary_invitation', {
      p_token_hash: hashToken(token),
      p_user_id: caller.userId,
      p_email: caller.email,
    })
    .single()
  if (error) {
    const code = ACCEPT_ERRORS[error.message as keyof typeof ACCEPT_ERRORS]
    if (code) return fail(code)
    // A racing second accept trips the one-Secretary-per-company index.
    if (error.code === '23505') return fail('conflict')
    throw error
  }

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: data.company_id,
    action: 'invitation.accepted',
    table: 'invitations',
    recordId: data.application_id,
    details: { kind: 'secretary_invite' },
  })
  return ok({ applicationId: data.application_id })
}
