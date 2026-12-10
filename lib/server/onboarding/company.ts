import 'server-only'

import { companySchema, normaliseRjscNumber, parseInput } from '@/lib/validations/onboarding'
import { writeAudit } from '../audit'
import type { Caller } from '../caller'
import { fail, invalidInput, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import { actorFor, getCurrentApplication, signupRole } from './application'
import { authorise, type CompanyRole } from './permissions'

// Step 3: find out whether a company is already on SHOBHA, then add it (or
// update it while the application is still editable).

const UNIQUE_VIOLATION = '23505'

/**
 * Whether a company with exactly this RJSC number or name is on SHOBHA.
 *
 * Exact matches only, and the answer is just yes or no: listing partial
 * matches would let anyone see which companies are signing up, and nothing
 * about a company may be visible before it is verified.
 */
export async function companyExists(db: AdminClient, query: string): Promise<boolean> {
  const trimmed = query.trim().replace(/\s+/g, ' ')
  if (trimmed.length < 3 || trimmed.length > 200) return false

  const byNumber = db
    .from('companies')
    .select('id', { count: 'exact', head: true })
    .eq('registration_number', normaliseRjscNumber(trimmed))
    .is('released_at', null) // closed applications release their company
  // Case-insensitive equality. Escape LIKE wildcards so "%" cannot match everything.
  const escaped = trimmed.replace(/[\\%_]/g, (c) => `\\${c}`)
  const byName = db
    .from('companies')
    .select('id', { count: 'exact', head: true })
    .ilike('name', escaped)
    .is('released_at', null)

  const [numberResult, nameResult] = await Promise.all([byNumber, byName])
  if (numberResult.error) throw numberResult.error
  if (nameResult.error) throw nameResult.error
  return (numberResult.count ?? 0) > 0 || (nameResult.count ?? 0) > 0
}

export async function searchCompany(
  db: AdminClient,
  caller: Caller | null,
  query: unknown
): Promise<ServiceResult<{ exists: boolean }>> {
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  if (typeof query !== 'string') return invalidInput({ query: 'required' })
  return ok({ exists: await companyExists(db, query) })
}

export type SavedCompany = { companyId: string; applicationId: string; role: CompanyRole }

export async function saveCompany(
  db: AdminClient,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<SavedCompany>> {
  if (!caller?.emailConfirmed) return fail('unauthenticated')

  const parsed = parseInput(companySchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  const company = parsed.data
  // Listed companies are marked "later" on the form; not supported yet.
  if (company.companyType === 'listed') return invalidInput({ companyType: 'choiceInvalid' })

  const current = await getCurrentApplication(db, caller.userId)

  // Already started: edit the same company instead of adding another.
  if (current) {
    const denied = authorise('edit_company', actorFor(caller, current), current.application.state)
    if (denied) return fail(denied)

    const { error } = await db
      .from('companies')
      .update({
        name: company.name,
        registration_number: company.registrationNumber,
        incorporation_date: company.incorporationDate,
        company_type: company.companyType,
        registered_address: company.registeredAddress,
      })
      .eq('id', current.company.id)
    if (error) {
      if (error.code === UNIQUE_VIOLATION) return fail('company_exists')
      throw error
    }
    await writeAudit(db, {
      actorId: caller.userId,
      companyId: current.company.id,
      action: 'company.updated',
      table: 'companies',
      recordId: current.company.id,
    })
    return ok({
      companyId: current.company.id,
      applicationId: current.application.id,
      role: current.role,
    })
  }

  const role = await signupRole(db, caller.userId)
  if (!role) return fail('forbidden')

  const { data, error } = await db
    .rpc('start_onboarding', {
      p_user_id: caller.userId,
      p_role: role,
      p_name: company.name,
      p_registration_number: company.registrationNumber,
      p_incorporation_date: company.incorporationDate,
      p_company_type: company.companyType,
      p_registered_address: company.registeredAddress,
    })
    .single()
  if (error) {
    // Either the RJSC number is taken, or this person just started another
    // application (a second click); both are reported as the company existing.
    if (error.code === UNIQUE_VIOLATION) return fail('company_exists')
    throw error
  }

  await writeAudit(db, {
    actorId: caller.userId,
    companyId: data.company_id,
    action: 'onboarding.started',
    table: 'onboarding_applications',
    recordId: data.application_id,
    details: { role },
  })
  return ok({ companyId: data.company_id, applicationId: data.application_id, role })
}
