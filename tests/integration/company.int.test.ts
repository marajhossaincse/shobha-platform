import { describe, expect, it } from 'vitest'
import type { Caller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { companyExists, saveCompany, searchCompany } from '@/lib/server/onboarding/company'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { uniqueEmail } from './helpers'

const db = getAdminClient()

/** A confirmed user who finished steps 1-2, as the server would see them. */
async function confirmedUser(role: 'secretary' | 'md'): Promise<Caller> {
  const email = uniqueEmail(`co-${role}`)
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: 'Strong-Pass-2026',
    email_confirm: true,
  })
  if (error) throw error
  const { error: profileError } = await db.from('users').insert({
    id: data.user.id,
    email,
    full_name: 'Test Person',
    role,
    account_status: 'active',
  })
  if (profileError) throw profileError
  return { userId: data.user.id, email, emailConfirmed: true, isStaff: false }
}

let counter = 0
/** A registration number no earlier test run has used. */
function uniqueRjsc() {
  return `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2021`
}

function companyInput(overrides: Record<string, unknown> = {}) {
  counter += 1
  return {
    name: `Test Company ${Date.now()}-${counter} Limited`,
    registrationNumber: uniqueRjsc(),
    incorporationDate: '2021-03-15',
    companyType: 'private',
    registeredAddress: 'House 1, Road 2, Dhaka 1212',
    ...overrides,
  }
}

describe('step 3: add company (local Supabase)', () => {
  it('needs a signed-in, confirmed user', async () => {
    expect(await searchCompany(db, null, 'anything')).toEqual({ ok: false, code: 'unauthenticated' })
    expect(await saveCompany(db, null, companyInput())).toEqual({ ok: false, code: 'unauthenticated' })
    const unconfirmed = { ...(await confirmedUser('secretary')), emailConfirmed: false }
    expect(await saveCompany(db, unconfirmed, companyInput())).toEqual({ ok: false, code: 'unauthenticated' })
  })

  it('creates a draft company, membership and application for a Secretary', async () => {
    const secretary = await confirmedUser('secretary')
    const number = uniqueRjsc()
    const input = companyInput({ registrationNumber: ` ${number.toLowerCase().replace('/', ' / ')} ` })
    const result = await saveCompany(db, secretary, input)
    expect(result).toMatchObject({ ok: true, data: { role: 'secretary' } })

    const current = await getCurrentApplication(db, secretary.userId)
    expect(current).toMatchObject({
      role: 'secretary',
      application: { state: 'draft', started_by: secretary.userId, started_by_role: 'secretary' },
      company: { status: 'draft', registration_number: number, name: input.name },
    })
  })

  it('updates the same company when the starter comes back, instead of adding another', async () => {
    const md = await confirmedUser('md')
    const first = await saveCompany(db, md, companyInput())
    const second = await saveCompany(db, md, companyInput({ registeredAddress: 'New address, Dhaka' }))
    expect(second.ok && first.ok && second.data.companyId).toBe(first.ok && first.data.companyId)

    const { data } = await db.from('companies').select('registered_address').eq('created_by', md.userId)
    expect(data).toEqual([{ registered_address: 'New address, Dhaka' }])
  })

  it('refuses a company that is already on SHOBHA, however the number is typed', async () => {
    const first = await confirmedUser('secretary')
    const other = await confirmedUser('md')
    const number = uniqueRjsc()
    const input = companyInput({ registrationNumber: number })
    await saveCompany(db, first, input)

    const retyped = number.toLowerCase().replace('/', ' / ')
    expect(await saveCompany(db, other, { ...input, registrationNumber: retyped })).toEqual({
      ok: false,
      code: 'company_exists',
    })
    expect(await getCurrentApplication(db, other.userId)).toBeNull()
  })

  it('search answers yes or no for exact matches only', async () => {
    const caller = await confirmedUser('secretary')
    const tag = Date.now().toString(36)
    const name = `Exact Match ${tag} Textiles Limited`
    const number = uniqueRjsc()
    await saveCompany(db, caller, companyInput({ name, registrationNumber: number }))

    expect(await searchCompany(db, caller, number.toLowerCase())).toEqual({ ok: true, data: { exists: true } })
    expect(await searchCompany(db, caller, `  exact match ${tag.toUpperCase()} TEXTILES limited `)).toEqual({
      ok: true,
      data: { exists: true },
    })
    expect(await companyExists(db, `Exact Match ${tag}`)).toBe(false)
    expect(await companyExists(db, '%')).toBe(false)
    expect(await companyExists(db, '%%%')).toBe(false)
    expect(await companyExists(db, `Exact Match ${tag} Textiles Limite_`)).toBe(false)
  })

  it('rejects listed companies for now, and invalid input', async () => {
    const caller = await confirmedUser('secretary')
    expect(await saveCompany(db, caller, companyInput({ companyType: 'listed' }))).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { companyType: 'choiceInvalid' },
    })
    expect(
      await saveCompany(db, caller, companyInput({ incorporationDate: '2999-01-01', registrationNumber: 'x' }))
    ).toMatchObject({
      ok: false,
      fieldErrors: { incorporationDate: 'dateInFuture', registrationNumber: 'rjscInvalid' },
    })
    expect(await getCurrentApplication(db, caller.userId)).toBeNull()
  })

  it('locks company details once the application is submitted', async () => {
    const caller = await confirmedUser('secretary')
    const saved = await saveCompany(db, caller, companyInput())
    if (!saved.ok) throw new Error('setup failed')
    await db
      .from('onboarding_applications')
      .update({ state: 'awaiting_md_confirmation', submitted_at: new Date().toISOString() })
      .eq('id', saved.data.applicationId)

    expect(await saveCompany(db, caller, companyInput())).toEqual({ ok: false, code: 'invalid_state' })
  })

  it('writes an audit entry naming the person', async () => {
    const caller = await confirmedUser('md')
    const saved = await saveCompany(db, caller, companyInput())
    if (!saved.ok) throw new Error('setup failed')
    const { data } = await db
      .from('audit_logs')
      .select('user_id, action')
      .eq('record_id', saved.data.applicationId)
      .order('created_at')
    // The trigger keeps row history (no user: the server wrote it); the
    // service adds the entry that names the person.
    expect(data).toEqual([
      { user_id: null, action: 'INSERT' },
      { user_id: caller.userId, action: 'onboarding.started' },
    ])
  })
})
