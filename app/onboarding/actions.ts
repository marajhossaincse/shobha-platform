'use server'

import { getLocale } from '@/lib/i18n/server'
import { createClient } from '@/lib/supabase/server'
import { getCaller } from '@/lib/server/caller'
import { createAccount, resendEmailCode, verifyEmailCode } from '@/lib/server/onboarding/account'
import { saveCompany, searchCompany } from '@/lib/server/onboarding/company'
import {
  confirmUpload,
  removeDocument,
  requestUpload,
  type UploadedDocument,
} from '@/lib/server/onboarding/documents'
import { changeMdDetails, saveMdDetails, submitApplication } from '@/lib/server/onboarding/pack'
import { withdrawApplication } from '@/lib/server/onboarding/status'
import {
  acceptSecretaryInvitation,
  inviteSecretary,
  resendSecretaryInvitation,
} from '@/lib/server/onboarding/invitations'
import {
  clearInviteToken,
  getInviteToken,
  mdConfirmCookie,
  setInviteToken,
} from '@/lib/server/onboarding/invite-cookie'
import {
  confirmMd,
  declineMd,
  mdDocumentUrl,
  resendMdConfirmation,
} from '@/lib/server/onboarding/md-confirmation'
import { looksLikeToken } from '@/lib/server/tokens'
import { getDeps } from '@/lib/server/deps'
import {
  clearPendingSignup,
  getPendingSignup,
  setPendingSignup,
} from '@/lib/server/onboarding/pending-signup'
import { fail, ok, runService, type ServiceResult } from '@/lib/server/result'
import { getAdminClient } from '@/lib/server/supabase/admin'

// Server Actions for the onboarding steps. Each one parses nothing
// itself: the services validate input and decide what is allowed.

type Next = { next: string }

export async function createAccountAction(input: unknown): Promise<ServiceResult<Next>> {
  return runService('createAccount', async () => {
    const result = await createAccount(
      { db: getAdminClient(), auth: await createClient() },
      input,
      await getLocale()
    )
    if (!result.ok) return result

    await setPendingSignup(result.data)
    return ok({ next: `/onboarding/${result.data.role}/step2` })
  })
}

export async function verifyEmailCodeAction(input: unknown): Promise<ServiceResult<Next>> {
  return runService('verifyEmailCode', async () => {
    const pending = await getPendingSignup()
    if (!pending) return fail('expired')

    const result = await verifyEmailCode(
      { db: getAdminClient(), auth: await createClient() },
      pending.email,
      input
    )
    if (!result.ok) return result

    await clearPendingSignup()
    // Step 3 sends anyone who came from a still-usable emailed link back to it.
    return ok({ next: `/onboarding/${result.data.role}/step3` })
  })
}

export async function resendEmailCodeAction(): Promise<ServiceResult<void>> {
  return runService('resendEmailCode', async () => {
    const pending = await getPendingSignup()
    if (!pending) return fail('expired')
    return resendEmailCode({ auth: await createClient() }, pending.email)
  })
}

export async function searchCompanyAction(query: unknown): Promise<ServiceResult<{ exists: boolean }>> {
  return runService('searchCompany', async () => {
    const db = getAdminClient()
    return searchCompany(db, await getCaller(db), query)
  })
}

export async function saveCompanyAction(input: unknown): Promise<ServiceResult<Next>> {
  return runService('saveCompany', async () => {
    const db = getAdminClient()
    const result = await saveCompany(db, await getCaller(db), input)
    if (!result.ok) return result
    return ok({ next: `/onboarding/${result.data.role}/step4` })
  })
}

// Step 4 (Secretary): the authorisation pack.

export async function requestUploadAction(
  input: unknown
): Promise<ServiceResult<{ path: string; token: string }>> {
  return runService('requestUpload', async () => {
    const deps = getDeps()
    return requestUpload(deps, await getCaller(deps.db), input)
  })
}

export async function confirmUploadAction(input: unknown): Promise<ServiceResult<UploadedDocument>> {
  return runService('confirmUpload', async () => {
    const deps = getDeps()
    return confirmUpload(deps, await getCaller(deps.db), input)
  })
}

export async function removeDocumentAction(input: unknown): Promise<ServiceResult<void>> {
  return runService('removeDocument', async () => {
    const deps = getDeps()
    return removeDocument(deps, await getCaller(deps.db), input)
  })
}

export async function saveMdDetailsAction(input: unknown): Promise<ServiceResult<void>> {
  return runService('saveMdDetails', async () => {
    const db = getAdminClient()
    return saveMdDetails(db, await getCaller(db), input)
  })
}

export async function submitApplicationAction(input: unknown): Promise<ServiceResult<Next>> {
  return runService('submitApplication', async () => {
    const deps = getDeps()
    const result = await submitApplication(deps, await getCaller(deps.db), input)
    if (!result.ok) return result
    return ok({ next: '/onboarding/secretary/step5' })
  })
}

// MD-first path.

export async function inviteSecretaryAction(input: unknown): Promise<ServiceResult<Next>> {
  return runService('inviteSecretary', async () => {
    const deps = getDeps()
    const result = await inviteSecretary(deps, await getCaller(deps.db), input)
    if (!result.ok) return result
    return ok({ next: '/onboarding/md/step5' })
  })
}

export async function resendSecretaryInvitationAction(): Promise<ServiceResult<void>> {
  return runService('resendSecretaryInvitation', async () => {
    const deps = getDeps()
    return resendSecretaryInvitation(deps, await getCaller(deps.db))
  })
}

/** The invitation page hands over the token from the link's fragment. */
export async function openInvitationAction(token: unknown): Promise<ServiceResult<void>> {
  return runService('openInvitation', async () => {
    if (!looksLikeToken(token)) return fail('not_found')
    await setInviteToken(token)
    return ok(undefined)
  })
}

export async function acceptInvitationAction(): Promise<ServiceResult<Next>> {
  return runService('acceptInvitation', async () => {
    const db = getAdminClient()
    const result = await acceptSecretaryInvitation(db, await getCaller(db), await getInviteToken())
    if (!result.ok) return result
    await clearInviteToken()
    return ok({ next: '/onboarding/secretary/step4' })
  })
}

// Secretary-first path: the MD's confirmation link.

export async function openMdConfirmationAction(token: unknown): Promise<ServiceResult<void>> {
  return runService('openMdConfirmation', async () => {
    if (!looksLikeToken(token)) return fail('not_found')
    await mdConfirmCookie.set(token)
    return ok(undefined)
  })
}

export async function mdDocumentUrlAction(documentType: unknown): Promise<ServiceResult<{ url: string }>> {
  return runService('mdDocumentUrl', async () => {
    const deps = getDeps()
    return mdDocumentUrl(deps, await getCaller(deps.db), await mdConfirmCookie.get(), documentType)
  })
}

export async function confirmMdAction(): Promise<ServiceResult<Next>> {
  return runService('confirmMd', async () => {
    const deps = getDeps()
    const result = await confirmMd(deps, await getCaller(deps.db), await mdConfirmCookie.get())
    if (!result.ok) return result
    await mdConfirmCookie.clear()
    return ok({ next: '/onboarding/md/step5' })
  })
}

export async function declineMdAction(input: unknown): Promise<ServiceResult<void>> {
  return runService('declineMd', async () => {
    const deps = getDeps()
    const result = await declineMd(deps, await getCaller(deps.db), await mdConfirmCookie.get(), input)
    if (result.ok) await mdConfirmCookie.clear()
    return result
  })
}

export async function resendMdConfirmationAction(): Promise<ServiceResult<void>> {
  return runService('resendMdConfirmation', async () => {
    const deps = getDeps()
    return resendMdConfirmation(deps, await getCaller(deps.db))
  })
}

// Step 5.

export async function changeMdDetailsAction(input: unknown): Promise<ServiceResult<void>> {
  return runService('changeMdDetails', async () => {
    const deps = getDeps()
    return changeMdDetails(deps, await getCaller(deps.db), input)
  })
}

export async function withdrawAction(): Promise<ServiceResult<void>> {
  return runService('withdraw', async () => {
    const deps = getDeps()
    return withdrawApplication(deps, await getCaller(deps.db))
  })
}
