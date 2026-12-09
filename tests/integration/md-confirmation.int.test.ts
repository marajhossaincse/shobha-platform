import { describe, expect, it } from 'vitest'
import { DOCUMENT_BUCKET, PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { SupabaseDocumentStore } from '@/lib/server/adapters/document-store'
import { MemoryMailer } from '@/lib/server/adapters/mailer'
import type { Caller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { saveCompany } from '@/lib/server/onboarding/company'
import { confirmUpload, requestUpload } from '@/lib/server/onboarding/documents'
import {
  confirmMd,
  declineMd,
  mdDocumentUrl,
  previewMdConfirmation,
  resendMdConfirmation,
} from '@/lib/server/onboarding/md-confirmation'
import { saveMdDetails, submitApplication } from '@/lib/server/onboarding/pack'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { visitorClient } from './helpers'
import { confirmedUser } from './users'

const db = getAdminClient()
const documents = new SupabaseDocumentStore(db)
const PDF = new TextEncoder().encode('%PDF-1.7\n% md confirmation test\n')

function deps(mailer: MemoryMailer, now = () => new Date()) {
  return { db, documents, mailer, now, appUrl: 'http://localhost:3000' }
}

const tokenIn = (mailer: MemoryMailer) =>
  mailer.sent.at(-1)!.text.match(/\/onboarding\/md\/confirm#token=([A-Za-z0-9_-]{43})/)![1]

/** A Secretary-first application, submitted and waiting for this MD. */
async function waitingForMd() {
  const secretary = await confirmedUser('secretary')
  const md = await confirmedUser('md')
  const mailer = new MemoryMailer()
  const saved = await saveCompany(db, secretary, {
    name: `MD Confirm ${Date.now()} Limited`,
    registrationNumber: `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2017`,
    incorporationDate: '2017-07-07',
    companyType: 'private',
    registeredAddress: 'Dhaka',
  })
  if (!saved.ok) throw new Error('setup failed')
  for (const documentType of PACK_DOCUMENT_TYPES) {
    const target = await requestUpload(deps(mailer), secretary, {
      documentType,
      contentType: 'application/pdf',
      size: PDF.byteLength,
    })
    if (!target.ok) throw new Error(target.code)
    const { error } = await visitorClient()
      .storage.from(DOCUMENT_BUCKET)
      .uploadToSignedUrl(target.data.path, target.data.token, new Blob([PDF], { type: 'application/pdf' }), {
        contentType: 'application/pdf',
      })
    if (error) throw error
    await confirmUpload(deps(mailer), secretary, { documentType, path: target.data.path, fileName: `${documentType}.pdf` })
  }
  await saveMdDetails(db, secretary, { fullName: 'The MD', email: md.email, mobile: '01812345678', namedInFormXii: true })
  const submitted = await submitApplication(deps(mailer), secretary, { declaration: true })
  if (!submitted.ok) throw new Error(submitted.code)
  return { secretary, md, mailer, token: tokenIn(mailer), applicationId: saved.data.applicationId }
}

describe('Secretary-first: the MD confirms or declines (local Supabase)', () => {
  it('the link alone shows the request but no documents', async () => {
    const { md, token } = await waitingForMd()
    const anonymous = await previewMdConfirmation(db, null, token, new Date())
    expect(anonymous).toMatchObject({ status: 'valid', email: md.email, secretaryName: 'Test Person', viewer: 'signed_out', documents: [] })

    const asMd = await previewMdConfirmation(db, md, token, new Date())
    expect(asMd).toMatchObject({ viewer: 'can_confirm' })
    expect(asMd.status === 'valid' && asMd.documents).toHaveLength(7)

    expect(await previewMdConfirmation(db, await confirmedUser('md'), token, new Date())).toMatchObject({ viewer: 'wrong_email' })
    expect(await previewMdConfirmation(db, null, token, new Date(Date.now() + 8 * 86_400_000))).toEqual({ status: 'expired' })
  })

  it('gives the MD a short-lived link to each file, and no one else', async () => {
    const { md, secretary, token } = await waitingForMd()
    const result = await mdDocumentUrl(deps(new MemoryMailer()), md, token, 'form_xii')
    if (!result.ok) throw new Error(result.code)
    const res = await fetch(result.data.url)
    expect(res.status).toBe(200)
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PDF)

    expect(await mdDocumentUrl(deps(new MemoryMailer()), secretary, token, 'form_xii')).toEqual({ ok: false, code: 'forbidden' })
    expect(await mdDocumentUrl(deps(new MemoryMailer()), null, token, 'form_xii')).toEqual({ ok: false, code: 'unauthenticated' })
    expect(await mdDocumentUrl(deps(new MemoryMailer()), md, token, '../../x')).toEqual({ ok: false, code: 'not_found' })
  })

  it('the MD confirms: SHOBHA reviews next and the Secretary is told', async () => {
    const { md, secretary, mailer, token, applicationId } = await waitingForMd()
    const secretaryAccount: Caller = { ...md, userId: secretary.userId, email: secretary.email }
    expect(await confirmMd(deps(mailer), secretaryAccount, token)).toEqual({ ok: false, code: 'forbidden' })

    expect(await confirmMd(deps(mailer), md, token)).toEqual({ ok: true, data: undefined })
    expect(await getCurrentApplication(db, md.userId)).toMatchObject({
      role: 'md',
      application: { id: applicationId, state: 'under_review', md_confirmed_by: md.userId },
    })
    expect(mailer.sent.at(-1)).toMatchObject({ to: secretary.email, subject: expect.stringContaining('confirmed you') })
    expect(await confirmMd(deps(mailer), md, token)).toEqual({ ok: false, code: 'not_found' })
  })

  it('anyone with the link can decline with a reason; the Secretary gets it', async () => {
    const { secretary, mailer, token, applicationId } = await waitingForMd()
    expect(await declineMd(deps(mailer), null, token, { reason: '  ' })).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { reason: 'required' },
    })
    expect(await declineMd(deps(mailer), null, token, { reason: 'Not our Company Secretary' })).toEqual({ ok: true, data: undefined })

    const { data } = await db.from('onboarding_applications').select('state, review_note').eq('id', applicationId).single()
    expect(data).toEqual({ state: 'rejected', review_note: 'Not our Company Secretary' })
    expect(mailer.sent.at(-1)!.to).toBe(secretary.email)
    expect(mailer.sent.at(-1)!.text).toContain('"Not our Company Secretary"')
    expect(await previewMdConfirmation(db, null, token, new Date())).toEqual({ status: 'invalid' })
  })

  it('the Secretary can resend the link, which replaces the old one', async () => {
    const { secretary, md, mailer, token } = await waitingForMd()
    expect(await resendMdConfirmation(deps(mailer), secretary)).toEqual({ ok: false, code: 'rate_limited' })
    expect(await resendMdConfirmation(deps(mailer), md)).toEqual({ ok: false, code: 'not_found' })

    const later = () => new Date(Date.now() + 61_000)
    expect(await resendMdConfirmation(deps(mailer, later), secretary)).toEqual({ ok: true, data: undefined })
    expect(mailer.sent.at(-1)!.to).toBe(md.email)
    const fresh = tokenIn(mailer)
    expect(fresh).not.toBe(token)
    expect(await previewMdConfirmation(db, null, token, new Date())).toEqual({ status: 'invalid' })
    expect(await previewMdConfirmation(db, null, fresh, new Date())).toMatchObject({ status: 'valid' })
  })
})
