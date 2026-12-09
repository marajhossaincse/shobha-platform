import { describe, expect, it } from 'vitest'
import { createAccount, resendEmailCode, verifyEmailCode } from '@/lib/server/onboarding/account'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { emailCount, latestCode, uniqueEmail, visitorClient } from './helpers'

const db = getAdminClient()

function accountInput(email: string, role: 'secretary' | 'md' = 'secretary') {
  return {
    role,
    fullName: 'Test Person',
    email,
    mobile: '1712-345678',
    password: 'Strong-Pass-2026',
    confirmPassword: 'Strong-Pass-2026',
    agreedToTerms: true,
    authorisedToAct: role === 'secretary' ? true : undefined,
  }
}

describe('steps 1-2: account and email code (local Supabase)', () => {
  it('creates a pending account, then activates it with the emailed code', async () => {
    const email = uniqueEmail('sec')
    const auth = visitorClient()

    const created = await createAccount({ db, auth }, accountInput(email.toUpperCase()), 'bn')
    expect(created).toEqual({ ok: true, data: { email, role: 'secretary' } })

    const { data: profile } = await db
      .from('users')
      .select('id, email, role, phone, preferred_locale, account_status, is_staff')
      .eq('email', email)
      .single()
    expect(profile).toMatchObject({
      email,
      role: 'secretary',
      phone: '+8801712345678',
      preferred_locale: 'bn',
      account_status: 'pending',
      is_staff: false,
    })

    // No session until the email is confirmed.
    expect((await auth.auth.getSession()).data.session).toBeNull()

    const code = await latestCode(email)
    const verified = await verifyEmailCode({ db, auth }, email, { code })
    expect(verified).toEqual({ ok: true, data: { role: 'secretary' } })
    expect((await auth.auth.getSession()).data.session?.user.email).toBe(email)

    const { data: after } = await db.from('users').select('account_status').eq('id', profile!.id).single()
    expect(after?.account_status).toBe('active')

    const { data: audit } = await db
      .from('audit_logs')
      .select('action')
      .eq('record_id', profile!.id)
      .eq('actor_is_service', true)
      .order('created_at')
    expect(audit?.map((a) => a.action)).toEqual(['account.created', 'account.email_confirmed'])
  })

  it('rejects a wrong code without signing in', async () => {
    const email = uniqueEmail('wrong')
    const auth = visitorClient()
    await createAccount({ db, auth }, accountInput(email, 'md'), 'en')
    const real = await latestCode(email)
    const wrong = real === '000000' ? '111111' : '000000'

    expect(await verifyEmailCode({ db, auth }, email, { code: wrong })).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { code: 'codeWrong' },
    })
    expect((await auth.auth.getSession()).data.session).toBeNull()

    // The real code still works afterwards, and the MD lands on the MD path.
    expect(await verifyEmailCode({ db, auth }, email, { code: real })).toEqual({
      ok: true,
      data: { role: 'md' },
    })
  })

  it('refuses a second account for the same email', async () => {
    const email = uniqueEmail('dup')
    const auth = visitorClient()
    await createAccount({ db, auth }, accountInput(email), 'en')
    await verifyEmailCode({ db, auth }, email, { code: await latestCode(email) })

    expect(await createAccount({ db, auth: visitorClient() }, accountInput(email, 'md'), 'en')).toEqual({
      ok: false,
      code: 'email_exists',
    })
    const { data } = await db.from('users').select('role').eq('email', email).single()
    expect(data?.role).toBe('secretary')
  })

  it('rate-limits resending, as the 45-second timer promises', async () => {
    const email = uniqueEmail('resend')
    await createAccount({ db, auth: visitorClient() }, accountInput(email), 'en')
    await latestCode(email)

    expect(await resendEmailCode({ auth: visitorClient() }, email)).toEqual({
      ok: false,
      code: 'rate_limited',
    })
    expect(await emailCount(email)).toBe(1)
  })

  it('rejects invalid input before calling Supabase', async () => {
    const email = uniqueEmail('invalid')
    const result = await createAccount(
      { db, auth: visitorClient() },
      { ...accountInput(email), password: 'weak', mobile: '123' },
      'en'
    )
    expect(result).toMatchObject({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { password: 'passwordWeak', mobile: 'mobileInvalid' },
    })
    expect(await emailCount(email)).toBe(0)
    const { data } = await db.from('users').select('id').eq('email', email)
    expect(data).toEqual([])
  })
})
