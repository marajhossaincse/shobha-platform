import 'server-only'

import { PACK_DOCUMENT_TYPES, type PackDocumentType } from '@/lib/onboarding/pack'
import { differentPerson, parseInput, reasonSchema } from '@/lib/validations/onboarding'
import { writeAudit } from '../audit'
import type { Caller } from '../caller'
import type { ServiceDeps } from '../deps'
import { fail, invalidInput, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import { createToken, hashToken, looksLikeToken, tokenExpiry } from '../tokens'
import { actorFor, getCurrentApplication, signupRole } from './application'
import { mdConfirmationEmail, mdConfirmedEmail, mdDeclinedEmail } from './emails'
import { MAX_SENDS, RESEND_GAP_SECONDS } from './invitations'
import { MD_CONFIRM_PATH } from './pack'
import { authorise } from './permissions'

// Secretary-first path, after submission: the MD opens the emailed link,
// signs in or creates an account with that address, checks the request and
// confirms the Secretary, or declines with a reason.

type Deps = Pick<ServiceDeps, 'db' | 'mailer' | 'now' | 'appUrl' | 'documents'>

export type MdConfirmationViewer = 'signed_out' | 'can_confirm' | 'wrong_email' | 'not_md' | 'busy'

export type MdConfirmationPreview =
  | { status: 'invalid' }
  | { status: 'expired' }
  | {
      status: 'valid'
      email: string
      mdName: string
      secretaryName: string
      company: { name: string; registrationNumber: string; companyType: string; incorporationDate: string }
      /** Uploaded files, for the signed-in MD only. */
      documents: { documentType: PackDocumentType; fileName: string }[]
      viewer: MdConfirmationViewer
    }

async function openConfirmation(db: AdminClient, token: string | null) {
  if (!looksLikeToken(token)) return null
  const { data, error } = await db
    .from('invitations')
    .select(
      'id, email, full_name, expires_at, accepted_at, revoked_at, invited_by, application_id, company_id, application:onboarding_applications!inner(state), company:companies!inner(name, registration_number, company_type, incorporation_date)'
    )
    .eq('token_hash', hashToken(token))
    .eq('kind', 'md_confirmation')
    .maybeSingle()
  if (error) throw error
  return data
}

type Confirmation = NonNullable<Awaited<ReturnType<typeof openConfirmation>>>

function usable(invite: Confirmation | null, now: Date): 'invalid' | 'expired' | 'valid' {
  if (!invite || invite.accepted_at || invite.revoked_at) return 'invalid'
  if (invite.application.state !== 'awaiting_md_confirmation') return 'invalid'
  return new Date(invite.expires_at) <= now ? 'expired' : 'valid'
}

async function viewerFor(db: AdminClient, caller: Caller | null, invite: Confirmation): Promise<MdConfirmationViewer> {
  if (!caller?.emailConfirmed) return 'signed_out'
  if (differentPerson(caller.email, invite.email)) return 'wrong_email'
  if ((await signupRole(db, caller.userId)) !== 'md') return 'not_md'
  return (await getCurrentApplication(db, caller.userId)) ? 'busy' : 'can_confirm'
}

async function profile(db: AdminClient, userId: string | null) {
  if (!userId) return null
  const { data, error } = await db.from('users').select('full_name, email').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function previewMdConfirmation(
  db: AdminClient,
  caller: Caller | null,
  token: string | null,
  now: Date
): Promise<MdConfirmationPreview> {
  const invite = await openConfirmation(db, token)
  const status = usable(invite, now)
  if (status !== 'valid' || !invite) return { status: status === 'expired' ? 'expired' : 'invalid' }

  const viewer = await viewerFor(db, caller, invite)
  const secretary = await profile(db, invite.invited_by)

  // File names only for the MD themselves: the link alone shows no documents.
  let documents: { documentType: PackDocumentType; fileName: string }[] = []
  if (viewer === 'can_confirm') {
    const { data, error } = await db
      .from('documents')
      .select('document_type, file_name')
      .eq('application_id', invite.application_id!)
      .in('document_type', [...PACK_DOCUMENT_TYPES])
    if (error) throw error
    documents = PACK_DOCUMENT_TYPES.flatMap((type) =>
      data.filter((d) => d.document_type === type).map((d) => ({ documentType: type, fileName: d.file_name }))
    )
  }

  return {
    status: 'valid',
    email: invite.email,
    mdName: invite.full_name ?? '',
    secretaryName: secretary?.full_name ?? '',
    company: {
      name: invite.company.name,
      registrationNumber: invite.company.registration_number,
      companyType: invite.company.company_type,
      incorporationDate: invite.company.incorporation_date,
    },
    documents,
    viewer,
  }
}

/** A short-lived link to one of the pack's files, for the MD checking the request. */
export async function mdDocumentUrl(
  deps: Pick<Deps, 'db' | 'documents' | 'now'>,
  caller: Caller | null,
  token: string | null,
  documentType: unknown
): Promise<ServiceResult<{ url: string }>> {
  const { db } = deps
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  if (typeof documentType !== 'string' || !PACK_DOCUMENT_TYPES.includes(documentType as PackDocumentType)) {
    return fail('not_found')
  }
  const invite = await openConfirmation(db, token)
  if (usable(invite, deps.now()) !== 'valid' || !invite) return fail('not_found')
  if ((await viewerFor(db, caller, invite)) !== 'can_confirm') return fail('forbidden')

  const { data, error } = await db
    .from('documents')
    .select('file_path')
    .eq('application_id', invite.application_id!)
    .eq('document_type', documentType as PackDocumentType)
    .maybeSingle()
  if (error) throw error
  if (!data) return fail('not_found')
  return ok({ url: await deps.documents.createDownloadUrl(data.file_path) })
}

const RPC_ERRORS = {
  invitation_invalid: 'not_found',
  invitation_expired: 'expired',
  email_mismatch: 'forbidden',
  already_in_application: 'conflict',
  invalid_state: 'invalid_state',
} as const

function rpcFailure(error: { message: string; code: string }) {
  const code = RPC_ERRORS[error.message as keyof typeof RPC_ERRORS]
  if (code) return fail(code)
  if (error.code === '23505') return fail('conflict')
  throw error
}

export async function confirmMd(
  deps: Deps,
  caller: Caller | null,
  token: string | null
): Promise<ServiceResult<void>> {
  const { db } = deps
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  if (!looksLikeToken(token)) return fail('not_found')
  if ((await signupRole(db, caller.userId)) !== 'md') return fail('forbidden')

  const invite = await openConfirmation(db, token)
  const { data, error } = await db
    .rpc('confirm_md', { p_token_hash: hashToken(token), p_user_id: caller.userId, p_email: caller.email })
    .single()
  if (error) return rpcFailure(error)

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: data.company_id,
    action: 'onboarding.md_confirmed',
    table: 'onboarding_applications',
    recordId: data.application_id,
  })

  const secretary = await profile(db, invite?.invited_by ?? null)
  const md = await profile(db, caller.userId)
  if (secretary && invite) {
    await deps.mailer.send(
      mdConfirmedEmail({
        to: secretary.email,
        secretaryName: secretary.full_name,
        mdName: md?.full_name ?? '',
        companyName: invite.company.name,
        link: `${deps.appUrl}/onboarding/secretary/step5`,
      })
    )
  }
  return ok(undefined)
}

export async function declineMd(
  deps: Deps,
  caller: Caller | null,
  token: string | null,
  input: unknown
): Promise<ServiceResult<void>> {
  const { db } = deps
  const parsed = parseInput(reasonSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  if (!looksLikeToken(token)) return fail('not_found')

  const invite = await openConfirmation(db, token)
  // Record who declined only when it is the MD themselves, signed in.
  const declinedBy =
    caller?.emailConfirmed && invite && !differentPerson(caller.email, invite.email) ? caller.userId : null

  const { data, error } = await db
    .rpc('decline_md', {
      p_token_hash: hashToken(token),
      // Generated types make every argument non-null; this one is nullable on purpose.
      p_user_id: declinedBy as string,
      p_note: parsed.data.reason,
    })
    .single()
  if (error) return rpcFailure(error)

  await writeAudit(db, {
    actorId: declinedBy,
    companyId: data.company_id,
    action: 'onboarding.md_declined',
    table: 'onboarding_applications',
    recordId: data.application_id,
  })

  const secretary = await profile(db, invite?.invited_by ?? null)
  if (secretary && invite) {
    await deps.mailer.send(
      mdDeclinedEmail({
        to: secretary.email,
        secretaryName: secretary.full_name,
        companyName: invite.company.name,
        reason: parsed.data.reason,
      })
    )
  }
  return ok(undefined)
}

/**
 * The Secretary sends the MD's link again. Only the hash is stored, so this
 * makes a new token: the earlier email's link stops working.
 */
export async function resendMdConfirmation(deps: Deps, caller: Caller | null): Promise<ServiceResult<void>> {
  const { db } = deps
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const denied = authorise('resend_invitation', actorFor(caller, current), current.application.state)
  if (denied) return fail(denied)
  if (current.role !== 'secretary' || current.application.state !== 'awaiting_md_confirmation') {
    return fail('invalid_state')
  }

  const { data: invite, error: findError } = await db
    .from('invitations')
    .select('id, email, full_name, last_sent_at, send_count')
    .eq('application_id', current.application.id)
    .eq('kind', 'md_confirmation')
    .is('accepted_at', null)
    .is('revoked_at', null)
    .maybeSingle()
  if (findError) throw findError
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
    .eq('send_count', invite.send_count)
    .is('accepted_at', null)
    .is('revoked_at', null)
    .select('id')
  if (error) throw error
  if (updated.length === 0) return fail('rate_limited')

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: current.company.id,
    action: 'invitation.resent',
    table: 'invitations',
    recordId: current.application.id,
    details: { kind: 'md_confirmation' },
  })
  const secretary = await profile(db, caller.userId)
  await deps.mailer.send(
    mdConfirmationEmail({
      to: invite.email,
      mdName: invite.full_name ?? '',
      secretaryName: secretary?.full_name ?? '',
      companyName: current.company.name,
      link: `${deps.appUrl}${MD_CONFIRM_PATH}#token=${token}`,
      expiresAt,
    })
  )
  return ok(undefined)
}
