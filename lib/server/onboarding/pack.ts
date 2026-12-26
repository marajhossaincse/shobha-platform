import 'server-only'

import { missingDocuments } from '@/lib/onboarding/pack'
import {
  differentPerson,
  mdDetailsSchema,
  parseInput,
  submitSchema,
  type FieldErrors,
} from '@/lib/validations/onboarding'
import { writeAudit } from '../audit'
import type { Caller } from '../caller'
import type { ServiceDeps } from '../deps'
import { fail, invalidInput, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import { createToken, tokenExpiry } from '../tokens'
import { MAX_SENDS, RESEND_GAP_SECONDS } from './invitations'
import { actorFor, getCurrentApplication } from './application'
import { listPackDocuments } from './documents'
import { mdConfirmationEmail } from './emails'
import { authorise } from './permissions'
import { transition } from './state'

// Step 4 (Secretary): name the MD, then submit the pack. Submitting sends the
// MD a link to confirm the Secretary (the confirm page is built in Phase 6).

/** Path of the MD's confirmation page. The token goes in the fragment so it
 *  never reaches server logs or Referer headers. */
export const MD_CONFIRM_PATH = '/onboarding/md/confirm'

async function ownContact(db: AdminClient, userId: string) {
  const { data, error } = await db
    .from('users')
    .select('full_name, phone')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export async function saveMdDetails(
  db: AdminClient,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<void>> {
  const parsed = parseInput(mdDetailsSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  if (!caller?.emailConfirmed) return fail('unauthenticated')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const denied = authorise('edit_md_details', actorFor(caller, current), current.application.state)
  if (denied) return fail(denied)

  // MD-first: the MD invited this Secretary, so the MD's details come from
  // their own account and stay as they are. Only the Form XII tick is saved.
  if (current.application.md_confirmed_at) {
    const { error } = await db
      .from('onboarding_applications')
      .update({ md_named_in_form_xii: true })
      .eq('id', current.application.id)
      .in('state', ['draft', 'changes_requested'])
    if (error) throw error
    return ok(undefined)
  }

  // The Secretary cannot name themselves as MD.
  const md = parsed.data
  const own = await ownContact(db, caller.userId)
  const errors: FieldErrors = {}
  if (!differentPerson(caller.email, md.email)) errors.email = 'sameAsOwnEmail'
  if (own.phone && own.phone === md.mobile) errors.mobile = 'sameAsOwnMobile'
  if (Object.keys(errors).length > 0) return invalidInput(errors)

  const { error } = await db
    .from('onboarding_applications')
    .update({
      md_full_name: md.fullName,
      md_email: md.email,
      md_phone: md.mobile,
      md_named_in_form_xii: true,
    })
    .eq('id', current.application.id)
    .in('state', ['draft', 'changes_requested'])
  if (error) throw error

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: current.company.id,
    action: 'onboarding.md_details_saved',
    table: 'onboarding_applications',
    recordId: current.application.id,
  })
  return ok(undefined)
}

type MailDeps = Pick<ServiceDeps, 'db' | 'mailer' | 'now' | 'appUrl'>

/**
 * A fresh confirmation link for the MD, replacing any earlier one. Returns
 * the plain token for the email; only its hash is stored.
 */
async function issueMdConfirmation(
  db: AdminClient,
  input: {
    applicationId: string
    companyId: string
    secretaryId: string
    md: { fullName: string; email: string; phone: string | null }
    now: Date
  }
) {
  const { token, hash } = createToken()
  const expiresAt = tokenExpiry(input.now)
  const { error: revokeError } = await db
    .from('invitations')
    .update({ revoked_at: input.now.toISOString() })
    .eq('application_id', input.applicationId)
    .eq('kind', 'md_confirmation')
    .is('accepted_at', null)
    .is('revoked_at', null)
  if (revokeError) throw revokeError

  const { data, error } = await db
    .from('invitations')
    .insert({
      kind: 'md_confirmation',
      role: 'md',
      company_id: input.companyId,
      application_id: input.applicationId,
      invited_by: input.secretaryId,
      email: input.md.email,
      full_name: input.md.fullName,
      phone: input.md.phone,
      token_hash: hash,
      expires_at: expiresAt.toISOString(),
      last_sent_at: input.now.toISOString(),
    })
    .select('id')
    .single()
  if (error) throw error
  return { invitationId: data.id, token, expiresAt }
}

async function sendMdConfirmation(
  deps: MailDeps,
  input: { secretaryId: string; md: { fullName: string; email: string }; companyName: string; token: string; expiresAt: Date }
) {
  const own = await ownContact(deps.db, input.secretaryId)
  await deps.mailer.send(
    mdConfirmationEmail({
      to: input.md.email,
      mdName: input.md.fullName,
      secretaryName: own.full_name,
      companyName: input.companyName,
      link: `${deps.appUrl}${MD_CONFIRM_PATH}#token=${input.token}`,
      expiresAt: input.expiresAt,
    })
  )
}

export async function submitApplication(
  deps: MailDeps,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<{ state: string }>> {
  const { db } = deps
  const parsed = parseInput(submitSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  if (!caller?.emailConfirmed) return fail('unauthenticated')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const { application, company } = current
  // After SHOBHA asks for changes, the fixed pack is submitted again.
  const event = application.state === 'changes_requested' ? 'resubmit' : 'submit'
  const denied = authorise(event, actorFor(caller, current), application.state)
  if (denied) return fail(denied)

  // Everything must be there: all files, and the MD's details.
  const uploaded = new Set((await listPackDocuments(db, application.id)).map((d) => d.documentType))
  const errors: FieldErrors = {}
  if (missingDocuments(uploaded).length > 0) errors.documents = 'required'
  const md = application
  if (!md.md_full_name || !md.md_email || !md.md_phone || !md.md_named_in_form_xii) {
    errors.mdDetails = 'required'
  }
  if (Object.keys(errors).length > 0) return invalidInput(errors)

  const now = deps.now()
  const moved = transition({ application, event, actorId: caller.userId, now })
  if (!moved.ok) return fail(moved.code)

  // Secretary-first: the MD gets a link to confirm. MD-first, or a fixed
  // pack after the MD already confirmed: no link is needed.
  const askMd = moved.to === 'awaiting_md_confirmation'
  const link = askMd
    ? await issueMdConfirmation(db, {
        applicationId: application.id,
        companyId: company.id,
        secretaryId: caller.userId,
        md: { fullName: md.md_full_name!, email: md.md_email!, phone: md.md_phone },
        now,
      })
    : null

  // Move the application only if nobody else moved it meanwhile.
  const { data: updated, error: updateError } = await db
    .from('onboarding_applications')
    .update(moved.patch)
    .eq('id', application.id)
    .eq('state', application.state)
    .select('state')
  if (updateError) throw updateError
  if (updated.length === 0) {
    if (link) {
      await db.from('invitations').update({ revoked_at: now.toISOString() }).eq('id', link.invitationId)
    }
    return fail('invalid_state')
  }

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: company.id,
    action: event === 'resubmit' ? 'onboarding.resubmitted' : 'onboarding.submitted',
    table: 'onboarding_applications',
    recordId: application.id,
    details: { to: moved.to },
  })

  if (link) {
    await sendMdConfirmation(deps, {
      secretaryId: caller.userId,
      md: { fullName: md.md_full_name!, email: md.md_email! },
      companyName: company.name,
      token: link.token,
      expiresAt: link.expiresAt,
    })
  }
  return ok({ state: moved.to })
}

/**
 * While waiting for the MD, the Secretary corrects the MD's details (a
 * mistyped email, for example). The old link stops working and the MD gets a
 * new one at the corrected address.
 */
export async function changeMdDetails(
  deps: MailDeps,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<void>> {
  const { db } = deps
  const parsed = parseInput(mdDetailsSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  if (!caller?.emailConfirmed) return fail('unauthenticated')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const { application, company } = current
  const denied = authorise('change_md', actorFor(caller, current), application.state)
  if (denied) return fail(denied)

  const md = parsed.data
  const own = await ownContact(db, caller.userId)
  const errors: FieldErrors = {}
  if (!differentPerson(caller.email, md.email)) errors.email = 'sameAsOwnEmail'
  if (own.phone && own.phone === md.mobile) errors.mobile = 'sameAsOwnMobile'
  if (Object.keys(errors).length > 0) return invalidInput(errors)

  // Same pace and limit as resending: this also sends an email.
  const { data: links, error: linksError } = await db
    .from('invitations')
    .select('last_sent_at')
    .eq('application_id', application.id)
    .eq('kind', 'md_confirmation')
    .order('last_sent_at', { ascending: false })
  if (linksError) throw linksError
  const now = deps.now()
  const last = links[0]
  if (links.length >= MAX_SENDS) return fail('rate_limited')
  if (last && (now.getTime() - new Date(last.last_sent_at).getTime()) / 1000 < RESEND_GAP_SECONDS) {
    return fail('rate_limited')
  }

  const { data: updated, error } = await db
    .from('onboarding_applications')
    .update({ md_full_name: md.fullName, md_email: md.email, md_phone: md.mobile, md_named_in_form_xii: true })
    .eq('id', application.id)
    .eq('state', 'awaiting_md_confirmation')
    .select('id')
  if (error) throw error
  if (updated.length === 0) return fail('invalid_state')

  const link = await issueMdConfirmation(db, {
    applicationId: application.id,
    companyId: company.id,
    secretaryId: caller.userId,
    md: { fullName: md.fullName, email: md.email, phone: md.mobile },
    now,
  })
  await writeAudit(db, {
    actorId: caller.userId,
    companyId: company.id,
    action: 'onboarding.md_changed',
    table: 'onboarding_applications',
    recordId: application.id,
  })
  await sendMdConfirmation(deps, {
    secretaryId: caller.userId,
    md: { fullName: md.fullName, email: md.email },
    companyName: company.name,
    token: link.token,
    expiresAt: link.expiresAt,
  })
  return ok(undefined)
}
