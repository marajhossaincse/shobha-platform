import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Locale } from '@/lib/i18n/config'
import type { Database } from '@/lib/types/database.types'
import { accountSchema, emailCodeSchema, parseInput } from '@/lib/validations/onboarding'
import { writeAudit } from '../audit'
import { fail, invalidInput, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import type { CompanyRole } from './permissions'

// Steps 1 and 2: create the account, then confirm the email with a 6-digit
// code sent by Supabase Auth (template: supabase/templates/confirmation.html).
//
// `auth` is a Supabase client bound to the visitor's cookies, so verifying the
// code signs them in. `db` is the service-role client for our own tables.

type AuthClient = SupabaseClient<Database>

export type AccountDeps = { db: AdminClient; auth: AuthClient }

/** Supabase Auth error codes we expect, mapped to our results. */
function mapAuthError(code: string | undefined): ServiceResult<never> | null {
  switch (code) {
    case 'user_already_exists':
    case 'email_exists':
      return fail('email_exists')
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return fail('rate_limited')
    case 'weak_password':
      return invalidInput({ password: 'passwordWeak' })
    default:
      return null
  }
}

export type CreatedAccount = { email: string; role: CompanyRole }

export async function createAccount(
  { db, auth }: AccountDeps,
  input: unknown,
  locale: Locale
): Promise<ServiceResult<CreatedAccount>> {
  const parsed = parseInput(accountSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  const account = parsed.data

  const { data, error } = await auth.auth.signUp({
    email: account.email,
    password: account.password,
    // Kept on the auth user for support only. Our own tables are the source
    // of truth: metadata can be changed by the user later.
    options: { data: { full_name: account.fullName } },
  })
  if (error) {
    const mapped = mapAuthError(error.code)
    if (mapped) return mapped
    throw error
  }
  // When the project hides existing emails, Supabase returns a user with no
  // identities instead of an error.
  if (!data.user || data.user.identities?.length === 0) return fail('email_exists')

  // Upsert: someone who never confirmed may sign up again with corrected
  // details; the auth user id stays the same.
  const { error: profileError } = await db.from('users').upsert(
    {
      id: data.user.id,
      email: account.email,
      full_name: account.fullName,
      role: account.role,
      phone: account.mobile,
      preferred_locale: locale,
      account_status: 'pending',
    },
    { onConflict: 'id' }
  )
  if (profileError) throw profileError

  await writeAudit(db, {
    actorId: data.user.id,
    companyId: null,
    action: 'account.created',
    table: 'users',
    recordId: data.user.id,
    details: { role: account.role },
  })

  return ok({ email: account.email, role: account.role })
}

export async function verifyEmailCode(
  { db, auth }: AccountDeps,
  email: string,
  input: unknown
): Promise<ServiceResult<{ role: CompanyRole }>> {
  const parsed = parseInput(emailCodeSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)

  const { data, error } = await auth.auth.verifyOtp({
    email,
    token: parsed.data.code,
    type: 'email',
  })
  if (error) {
    // Supabase uses otp_expired for both wrong and expired codes.
    if (error.code === 'otp_expired' || error.code === 'otp_disabled') {
      return invalidInput({ code: 'codeWrong' })
    }
    const mapped = mapAuthError(error.code)
    if (mapped) return mapped
    throw error
  }
  if (!data.user) throw new Error('verifyOtp returned no user')

  const { data: profile, error: profileError } = await db
    .from('users')
    .update({ account_status: 'active' })
    .eq('id', data.user.id)
    .select('role')
    .single()
  if (profileError) throw profileError

  await writeAudit(db, {
    actorId: data.user.id,
    companyId: null,
    action: 'account.email_confirmed',
    table: 'users',
    recordId: data.user.id,
  })

  const role = profile.role === 'md' ? 'md' : 'secretary'
  return ok({ role })
}

export async function resendEmailCode(
  { auth }: Pick<AccountDeps, 'auth'>,
  email: string
): Promise<ServiceResult<void>> {
  const { error } = await auth.auth.resend({ type: 'signup', email })
  if (error) {
    const mapped = mapAuthError(error.code)
    if (mapped) return mapped
    throw error
  }
  return ok(undefined)
}
