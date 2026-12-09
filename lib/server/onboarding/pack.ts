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

export async function submitApplication(
  deps: Pick<ServiceDeps, 'db' | 'mailer' | 'now' | 'appUrl'>,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<{ state: string }>> {
  const { db, mailer } = deps
  const parsed = parseInput(submitSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  if (!caller?.emailConfirmed) return fail('unauthenticated')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const { application, company } = current
  const denied = authorise('submit', actorFor(caller, current), application.state)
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
  const moved = transition({ application, event: 'submit', actorId: caller.userId, now })
  if (!moved.ok) return fail(moved.code)

  // Secretary-first: a fresh link for the MD, replacing any earlier one.
  // MD-first: the MD already chose this Secretary, so no link is needed.
  const askMd = moved.to === 'awaiting_md_confirmation'
  const { token, hash } = createToken()
  const expiresAt = tokenExpiry(now)
  let invitationId: string | null = null
  if (askMd) {
    const { error: revokeError } = await db
      .from('invitations')
      .update({ revoked_at: now.toISOString() })
      .eq('application_id', application.id)
      .eq('kind', 'md_confirmation')
      .is('accepted_at', null)
      .is('revoked_at', null)
    if (revokeError) throw revokeError

    const { data: invitation, error: inviteError } = await db
      .from('invitations')
      .insert({
        kind: 'md_confirmation',
        role: 'md',
        company_id: company.id,
        application_id: application.id,
        invited_by: caller.userId,
        email: md.md_email!,
        full_name: md.md_full_name,
        phone: md.md_phone,
        token_hash: hash,
        expires_at: expiresAt.toISOString(),
        last_sent_at: now.toISOString(),
      })
      .select('id')
      .single()
    if (inviteError) throw inviteError
    invitationId = invitation.id
  }

  // Move the application only if nobody else moved it meanwhile.
  const { data: updated, error: updateError } = await db
    .from('onboarding_applications')
    .update(moved.patch)
    .eq('id', application.id)
    .eq('state', application.state)
    .select('state')
  if (updateError) throw updateError
  if (updated.length === 0) {
    if (invitationId) {
      await db.from('invitations').update({ revoked_at: now.toISOString() }).eq('id', invitationId)
    }
    return fail('invalid_state')
  }

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: company.id,
    action: 'onboarding.submitted',
    table: 'onboarding_applications',
    recordId: application.id,
    details: { to: moved.to },
  })

  if (askMd) {
    const own = await ownContact(db, caller.userId)
    await mailer.send(
      mdConfirmationEmail({
        to: md.md_email!,
        mdName: md.md_full_name!,
        secretaryName: own.full_name,
        companyName: company.name,
        link: `${deps.appUrl}${MD_CONFIRM_PATH}#token=${token}`,
        expiresAt,
      })
    )
  }
  return ok({ state: moved.to })
}
