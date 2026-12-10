import { describe, expect, it } from 'vitest'
import { MemoryMailer } from '@/lib/server/adapters/mailer'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { companyExists, saveCompany } from '@/lib/server/onboarding/company'
import { inviteSecretary } from '@/lib/server/onboarding/invitations'
import { confirmMd, declineMd, previewMdConfirmation } from '@/lib/server/onboarding/md-confirmation'
import { changeMdDetails, submitApplication } from '@/lib/server/onboarding/pack'
import { getStatus, withdrawApplication } from '@/lib/server/onboarding/status'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { deps, tokenIn, waitingForMd } from './flows'
import { confirmedUser } from './users'

const db = getAdminClient()
const later = (seconds: number) => () => new Date(Date.now() + seconds * 1000)

describe('step 5: status, corrections and withdrawing (local Supabase)', () => {
  it('shows the Secretary where things stand while waiting for the MD', async () => {
    const { secretary, md } = await waitingForMd()
    const status = await getStatus(db, secretary.userId)
    expect(status).toMatchObject({
      role: 'secretary',
      state: 'awaiting_md_confirmation',
      startedBy: 'secretary',
      md: { name: 'The MD', email: md.email, phone: '+8801812345678' },
      documentCount: 7,
      closedBy: null,
      pendingLink: { kind: 'md_confirmation', email: md.email },
    })
    expect(status!.pendingLink!.nextSendAt).not.toBeNull()
  })

  it('the Secretary corrects the MD email: the old link dies, the new address gets one', async () => {
    const { secretary, mailer, token } = await waitingForMd()
    const corrected = { fullName: 'Right MD', email: `right-md-${Date.now()}@example.test`, mobile: '01812345670', namedInFormXii: true }

    expect(await changeMdDetails(deps(mailer), secretary, corrected)).toEqual({ ok: false, code: 'rate_limited' })
    expect(await changeMdDetails(deps(mailer, later(61)), secretary, { ...corrected, email: secretary.email })).toMatchObject({
      fieldErrors: { email: 'sameAsOwnEmail' },
    })
    expect(await changeMdDetails(deps(mailer, later(61)), secretary, corrected)).toEqual({ ok: true, data: undefined })

    expect(mailer.sent.at(-1)!.to).toBe(corrected.email)
    expect(await previewMdConfirmation(db, null, token, new Date())).toEqual({ status: 'invalid' })
    expect(await previewMdConfirmation(db, null, tokenIn(mailer), new Date())).toMatchObject({
      status: 'valid',
      email: corrected.email,
      mdName: 'Right MD',
    })
    expect((await getStatus(db, secretary.userId))!.md).toMatchObject({ name: 'Right MD', email: corrected.email })
  })

  it('only the Secretary corrects the MD, and only while waiting', async () => {
    const { secretary, md, mailer, token } = await waitingForMd()
    const input = { fullName: 'X', email: 'x@example.test', mobile: '01812345670', namedInFormXii: true }
    expect(await changeMdDetails(deps(mailer, later(61)), md, input)).toEqual({ ok: false, code: 'not_found' })
    await confirmMd(deps(mailer), md, token)
    expect(await changeMdDetails(deps(mailer, later(61)), secretary, input)).toEqual({ ok: false, code: 'invalid_state' })
    expect((await getStatus(db, md.userId))!).toMatchObject({ role: 'md', state: 'under_review', pendingLink: null })
  })

  it('withdrawing closes the request, frees the company and lets the person start again', async () => {
    const { secretary, md, token, applicationId } = await waitingForMd()
    const { data: company } = await db
      .from('onboarding_applications')
      .select('company:companies!inner(name, registration_number)')
      .eq('id', applicationId)
      .single()
    expect(await companyExists(db, company!.company.registration_number)).toBe(true)

    expect(await withdrawApplication(deps(new MemoryMailer()), md)).toEqual({ ok: false, code: 'not_found' })
    expect(await withdrawApplication(deps(new MemoryMailer()), secretary)).toEqual({ ok: true, data: undefined })
    expect(await withdrawApplication(deps(new MemoryMailer()), secretary)).toEqual({ ok: false, code: 'not_found' })

    expect(await getStatus(db, secretary.userId)).toMatchObject({ state: 'withdrawn', closedBy: 'applicant', pendingLink: null })
    expect(await getCurrentApplication(db, secretary.userId)).toBeNull()
    expect(await previewMdConfirmation(db, null, token, new Date())).toEqual({ status: 'invalid' })
    expect(await companyExists(db, company!.company.registration_number)).toBe(false)

    // The same company can be added again, by the same person.
    const again = await saveCompany(db, secretary, {
      name: company!.company.name,
      registrationNumber: company!.company.registration_number,
      incorporationDate: '2017-07-07',
      companyType: 'private',
      registeredAddress: 'Dhaka',
    })
    expect(again).toMatchObject({ ok: true })
    expect(await getStatus(db, secretary.userId)).toMatchObject({ state: 'draft' })
  })

  it('a fixed pack goes straight back to SHOBHA after changes are requested', async () => {
    const { secretary, md, mailer, token, applicationId } = await waitingForMd()
    await confirmMd(deps(mailer), md, token)
    await db
      .from('onboarding_applications')
      .update({ state: 'changes_requested', reviewed_at: new Date().toISOString(), review_note: 'Board resolution unsigned' })
      .eq('id', applicationId)

    expect(await getStatus(db, secretary.userId)).toMatchObject({ state: 'changes_requested', reviewNote: 'Board resolution unsigned' })
    const sent = mailer.sent.length
    expect(await submitApplication(deps(mailer), secretary, { declaration: true })).toEqual({ ok: true, data: { state: 'under_review' } })
    expect(mailer.sent).toHaveLength(sent) // the MD is not asked again
  })

  it('the MD sees the invited Secretary, and a decline is shown as the MD\'s', async () => {
    const md = await confirmedUser('md')
    const mailer = new MemoryMailer()
    await saveCompany(db, md, {
      name: `Status MD ${Date.now()} Limited`,
      registrationNumber: `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2016`,
      incorporationDate: '2016-06-06',
      companyType: 'private',
      registeredAddress: 'Dhaka',
    })
    await inviteSecretary(deps(mailer), md, { fullName: 'Named Secretary', email: `named-${Date.now()}@example.test`, mobile: '01912345678' })
    expect(await getStatus(db, md.userId)).toMatchObject({
      role: 'md',
      state: 'draft',
      startedBy: 'md',
      secretary: { name: 'Named Secretary' },
      pendingLink: { kind: 'secretary_invite' },
    })

    const declined = await waitingForMd()
    await declineMd(deps(declined.mailer), null, declined.token, { reason: 'Not ours' })
    expect(await getStatus(db, declined.secretary.userId)).toMatchObject({ state: 'rejected', closedBy: 'md', reviewNote: 'Not ours' })
  })
})
