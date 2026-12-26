import { describe, expect, it } from 'vitest'
import { DOCUMENT_BUCKET, PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { SupabaseDocumentStore } from '@/lib/server/adapters/document-store'
import { MemoryMailer } from '@/lib/server/adapters/mailer'
import type { Caller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { saveCompany } from '@/lib/server/onboarding/company'
import { confirmUpload, requestUpload } from '@/lib/server/onboarding/documents'
import {
  acceptSecretaryInvitation,
  inviteSecretary,
  previewInvitation,
  resendSecretaryInvitation,
} from '@/lib/server/onboarding/invitations'
import { saveMdDetails, submitApplication } from '@/lib/server/onboarding/pack'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { visitorClient } from './helpers'
import { confirmedUser } from './users'

const db = getAdminClient()
const documents = new SupabaseDocumentStore(db)

function deps(mailer: MemoryMailer, now = () => new Date()) {
  return { db, documents, mailer, now, appUrl: 'http://localhost:3000' }
}

const tokenIn = (mailer: MemoryMailer, index = -1) =>
  mailer.sent.at(index)!.text.match(/\/onboarding\/invite#token=([A-Za-z0-9_-]{43})/)![1]

async function mdWithCompany() {
  const md = await confirmedUser('md', { phone: '+8801711000001' })
  const saved = await saveCompany(db, md, {
    name: `Invite Test ${Date.now()} Limited`,
    registrationNumber: `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2019`,
    incorporationDate: '2019-05-01',
    companyType: 'public',
    registeredAddress: 'Dhaka',
  })
  if (!saved.ok) throw new Error('setup failed')
  return { md, applicationId: saved.data.applicationId }
}

async function invited(md: Caller, mailer: MemoryMailer) {
  const secretary = await confirmedUser('secretary')
  const sent = await inviteSecretary(deps(mailer), md, {
    fullName: 'Invited Secretary',
    email: secretary.email,
    mobile: '01912345678',
  })
  expect(sent).toEqual({ ok: true, data: undefined })
  return { secretary, token: tokenIn(mailer) }
}

describe('MD-first: invite and accept the Secretary (local Supabase)', () => {
  it('emails an invitation, storing only the hash', async () => {
    const { md, applicationId } = await mdWithCompany()
    const mailer = new MemoryMailer()
    const { secretary, token } = await invited(md, mailer)

    expect(mailer.sent[0].to).toBe(secretary.email)
    expect(mailer.sent[0].text).toContain('Invited Secretary')
    const { data } = await db
      .from('invitations')
      .select('kind, token, token_hash, phone')
      .eq('application_id', applicationId)
    expect(data).toEqual([
      { kind: 'secretary_invite', token: null, token_hash: expect.stringMatching(/^[0-9a-f]{64}$/), phone: '+8801912345678' },
    ])
    expect(data![0].token_hash).not.toContain(token)
  })

  it('only the MD invites, and not themselves', async () => {
    const { md } = await mdWithCompany()
    const mailer = new MemoryMailer()
    expect(
      await inviteSecretary(deps(mailer), md, { fullName: 'Me', email: md.email, mobile: '01711000001' })
    ).toEqual({ ok: false, code: 'invalid_input', fieldErrors: { email: 'sameAsOwnEmail', mobile: 'sameAsOwnMobile' } })

    const secretaryStarter = await confirmedUser('secretary')
    await saveCompany(db, secretaryStarter, {
      name: `Sec First ${Date.now()} Limited`,
      registrationNumber: `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2018`,
      incorporationDate: '2018-01-01',
      companyType: 'private',
      registeredAddress: 'Dhaka',
    })
    expect(
      await inviteSecretary(deps(mailer), secretaryStarter, { fullName: 'X', email: 'x@example.test', mobile: '01912345678' })
    ).toEqual({ ok: false, code: 'forbidden' })
    expect(mailer.sent).toHaveLength(0)
  })

  it('a new invitation or a resend replaces the earlier link', async () => {
    const { md } = await mdWithCompany()
    const mailer = new MemoryMailer()
    const { secretary, token: first } = await invited(md, mailer)

    // Resending too soon is refused; a minute later it works and changes the link.
    expect(await resendSecretaryInvitation(deps(mailer), md)).toEqual({ ok: false, code: 'rate_limited' })
    const later = () => new Date(Date.now() + 61_000)
    expect(await resendSecretaryInvitation(deps(mailer, later), md)).toEqual({ ok: true, data: undefined })
    const second = tokenIn(mailer)
    expect(second).not.toBe(first)
    expect(await previewInvitation(db, null, first, new Date())).toEqual({ status: 'invalid' })
    expect(await previewInvitation(db, secretary, second, new Date())).toMatchObject({
      status: 'valid',
      email: secretary.email,
      viewer: 'can_accept',
    })

    // Inviting someone else revokes the open invitation.
    const other = await confirmedUser('secretary')
    await inviteSecretary(deps(mailer), md, { fullName: 'Other', email: other.email, mobile: '01912345679' })
    expect(await previewInvitation(db, null, second, new Date())).toEqual({ status: 'invalid' })
  })

  it('the preview tells each visitor what they can do', async () => {
    const { md } = await mdWithCompany()
    const mailer = new MemoryMailer()
    const { secretary, token } = await invited(md, mailer)

    expect(await previewInvitation(db, null, 'not-a-token', new Date())).toEqual({ status: 'invalid' })
    expect(await previewInvitation(db, null, token, new Date(Date.now() + 8 * 86_400_000))).toEqual({ status: 'expired' })
    expect(await previewInvitation(db, null, token, new Date())).toMatchObject({ viewer: 'signed_out', mdName: 'Test Person' })
    expect(await previewInvitation(db, await confirmedUser('secretary'), token, new Date())).toMatchObject({
      viewer: 'wrong_email',
    })
    expect(await previewInvitation(db, { ...secretary, email: secretary.email.toUpperCase() }, token, new Date())).toMatchObject({
      viewer: 'can_accept',
    })
  })

  it('accepting joins the company once; then the Secretary submits straight to SHOBHA review', async () => {
    const { md, applicationId } = await mdWithCompany()
    const mailer = new MemoryMailer()
    const { secretary, token } = await invited(md, mailer)

    expect(await acceptSecretaryInvitation(db, await confirmedUser('secretary'), token)).toEqual({
      ok: false,
      code: 'forbidden',
    })
    expect(await acceptSecretaryInvitation(db, secretary, token)).toEqual({ ok: true, data: { applicationId } })
    expect(await acceptSecretaryInvitation(db, secretary, token)).toEqual({ ok: false, code: 'not_found' })
    expect((await getCurrentApplication(db, secretary.userId))?.role).toBe('secretary')

    // The MD can no longer change who the Secretary is.
    expect(
      await inviteSecretary(deps(mailer), md, { fullName: 'Late', email: 'late@example.test', mobile: '01912345670' })
    ).toEqual({ ok: false, code: 'invalid_state' })

    // The Secretary uploads the pack and ticks the Form XII box; the MD's
    // details stay those of the MD's account, whatever is sent.
    for (const documentType of PACK_DOCUMENT_TYPES) {
      const bytes = new TextEncoder().encode('%PDF-1.7\n')
      const target = await requestUpload(deps(mailer), secretary, {
        documentType,
        contentType: 'application/pdf',
        size: bytes.byteLength,
      })
      if (!target.ok) throw new Error(target.code)
      const { error } = await visitorClient()
        .storage.from(DOCUMENT_BUCKET)
        .uploadToSignedUrl(target.data.path, target.data.token, new Blob([bytes], { type: 'application/pdf' }), {
          contentType: 'application/pdf',
        })
      expect(error).toBeNull()
      expect(await confirmUpload(deps(mailer), secretary, { documentType, path: target.data.path, fileName: 'a.pdf' })).toMatchObject({ ok: true })
    }
    expect(
      await saveMdDetails(db, secretary, { fullName: 'Someone Else', email: 'else@example.test', mobile: '01812345678', namedInFormXii: true })
    ).toEqual({ ok: true, data: undefined })

    const sentBefore = mailer.sent.length
    expect(await submitApplication(deps(mailer), secretary, { declaration: true })).toEqual({
      ok: true,
      data: { state: 'under_review' },
    })
    expect(mailer.sent).toHaveLength(sentBefore) // no MD confirmation email

    const { data: app } = await db
      .from('onboarding_applications')
      .select('state, md_email, md_named_in_form_xii, md_confirmed_by')
      .eq('id', applicationId)
      .single()
    expect(app).toEqual({ state: 'under_review', md_email: md.email, md_named_in_form_xii: true, md_confirmed_by: md.userId })
    const { count } = await db
      .from('invitations')
      .select('id', { count: 'exact', head: true })
      .eq('application_id', applicationId)
      .eq('kind', 'md_confirmation')
    expect(count).toBe(0)
  })

  it('an MD account cannot accept a Secretary invitation', async () => {
    const { md } = await mdWithCompany()
    const mailer = new MemoryMailer()
    const otherMd = await confirmedUser('md')
    await inviteSecretary(deps(mailer), md, { fullName: 'Wrong Role', email: otherMd.email, mobile: '01912345671' })
    expect(await acceptSecretaryInvitation(db, otherMd, tokenIn(mailer))).toEqual({ ok: false, code: 'forbidden' })
    expect(await previewInvitation(db, otherMd, tokenIn(mailer), new Date())).toMatchObject({ viewer: 'not_secretary' })
  })
})
