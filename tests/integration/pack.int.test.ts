import { describe, expect, it } from 'vitest'
import { DOCUMENT_BUCKET, PACK_DOCUMENT_TYPES, type PackDocumentType } from '@/lib/onboarding/pack'
import { SupabaseDocumentStore } from '@/lib/server/adapters/document-store'
import { MemoryMailer } from '@/lib/server/adapters/mailer'
import type { Caller } from '@/lib/server/caller'
import { saveCompany } from '@/lib/server/onboarding/company'
import { confirmUpload, removeDocument, requestUpload } from '@/lib/server/onboarding/documents'
import { saveMdDetails, submitApplication } from '@/lib/server/onboarding/pack'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { hashToken } from '@/lib/server/tokens'
import { uniqueEmail, visitorClient } from './helpers'
import { confirmedUser } from './users'

const db = getAdminClient()
const documents = new SupabaseDocumentStore(db)

const PDF = new TextEncoder().encode('%PDF-1.7\n% test file\n')
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const HTML = new TextEncoder().encode('<html><script>alert(1)</script></html>')

function deps(mailer = new MemoryMailer()) {
  return { db, documents, mailer, now: () => new Date(), appUrl: 'http://localhost:3000' }
}

async function startedSecretary() {
  const secretary = await confirmedUser('secretary', { phone: `+88017${Date.now() % 100_000_000}`.slice(0, 14) })
  const saved = await saveCompany(db, secretary, {
    name: `Pack Test ${Date.now()} Limited`,
    registrationNumber: `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2021`,
    incorporationDate: '2021-03-15',
    companyType: 'private',
    registeredAddress: 'Dhaka',
  })
  if (!saved.ok) throw new Error(`setup failed: ${saved.code}`)
  return { secretary, applicationId: saved.data.applicationId, companyId: saved.data.companyId }
}

/** What the browser does: ask for a URL, upload with the anon key, confirm. */
async function uploadAs(
  caller: Caller,
  documentType: PackDocumentType,
  bytes: Uint8Array<ArrayBuffer>,
  contentType: 'application/pdf' | 'image/png' = 'application/pdf'
) {
  const target = await requestUpload(deps(), caller, { documentType, contentType, size: bytes.byteLength })
  if (!target.ok) return target
  const { error } = await visitorClient()
    .storage.from(DOCUMENT_BUCKET)
    .uploadToSignedUrl(target.data.path, target.data.token, new Blob([bytes], { type: contentType }), {
      contentType,
    })
  if (error) throw error
  const confirmed = await confirmUpload(deps(), caller, {
    documentType,
    path: target.data.path,
    fileName: `C:\\fakepath\\${documentType}.pdf`,
  })
  return { ...confirmed, path: target.data.path }
}

const validMd = (overrides: Record<string, unknown> = {}) => ({
  fullName: 'Managing Director',
  email: uniqueEmail('md'),
  mobile: '01812345678',
  namedInFormXii: true,
  ...overrides,
})

describe('step 4: authorisation pack (local Supabase)', () => {
  it('stores an upload only after checking the real file, and replaces earlier files', async () => {
    const { secretary, applicationId } = await startedSecretary()

    const first = await uploadAs(secretary, 'form_xii', PDF)
    expect(first).toMatchObject({ ok: true, data: { documentType: 'form_xii', fileName: 'form_xii.pdf' } })

    const second = await uploadAs(secretary, 'form_xii', PNG, 'image/png')
    expect(second.ok).toBe(true)

    const { data: rows } = await db
      .from('documents')
      .select('file_path, mime_type, sha256')
      .eq('application_id', applicationId)
    expect(rows).toHaveLength(1)
    expect(rows![0]).toMatchObject({ mime_type: 'image/png', file_path: 'path' in second ? second.path : '' })
    expect(rows![0].sha256).toMatch(/^[0-9a-f]{64}$/)
    // The replaced file is gone from storage too.
    expect(await documents.stat('path' in first ? first.path : '')).toBeNull()
  })

  it('refuses a file whose bytes do not match its type, and deletes it', async () => {
    const { secretary, applicationId } = await startedSecretary()
    const result = await uploadAs(secretary, 'moa_aoa', HTML)
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', fieldErrors: { file: 'fileTypeWrong' } })
    expect(await documents.stat('path' in result ? result.path : '')).toBeNull()
    const { data } = await db.from('documents').select('id').eq('application_id', applicationId)
    expect(data).toEqual([])
  })

  it("will not record another application's file or a made-up path", async () => {
    const a = await startedSecretary()
    const b = await startedSecretary()
    const target = await requestUpload(deps(), a.secretary, {
      documentType: 'schedule_x',
      contentType: 'application/pdf',
      size: PDF.byteLength,
    })
    if (!target.ok) throw new Error('setup failed')

    expect(
      await confirmUpload(deps(), b.secretary, { documentType: 'schedule_x', path: target.data.path, fileName: 'x.pdf' })
    ).toEqual({ ok: false, code: 'forbidden' })
    expect(
      await confirmUpload(deps(), a.secretary, {
        documentType: 'schedule_x',
        path: `${a.companyId}/${a.applicationId}/../../other.pdf`,
        fileName: 'x.pdf',
      })
    ).toEqual({ ok: false, code: 'forbidden' })
    // A path for a different document type is refused as well.
    expect(
      await confirmUpload(deps(), a.secretary, { documentType: 'form_xii', path: target.data.path, fileName: 'x.pdf' })
    ).toEqual({ ok: false, code: 'forbidden' })
  })

  it('only the Secretary uploads, and only signed-in people', async () => {
    const md = await confirmedUser('md')
    await saveCompany(db, md, {
      name: `MD First ${Date.now()} Limited`,
      registrationNumber: `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2020`,
      incorporationDate: '2020-01-01',
      companyType: 'private',
      registeredAddress: 'Dhaka',
    })
    const request = { documentType: 'form_xii', contentType: 'application/pdf', size: 100 }
    expect(await requestUpload(deps(), md, request)).toEqual({ ok: false, code: 'forbidden' })
    expect(await requestUpload(deps(), null, request)).toEqual({ ok: false, code: 'unauthenticated' })
    expect(await requestUpload(deps(), await confirmedUser('secretary'), request)).toEqual({
      ok: false,
      code: 'not_found',
    })
  })

  it('removes a document from the database and storage', async () => {
    const { secretary, applicationId } = await startedSecretary()
    const uploaded = await uploadAs(secretary, 'nid_front', PNG, 'image/png')
    expect(await removeDocument(deps(), secretary, { documentType: 'nid_front' })).toEqual({ ok: true, data: undefined })
    expect(await documents.stat('path' in uploaded ? uploaded.path : '')).toBeNull()
    const { data } = await db.from('documents').select('id').eq('application_id', applicationId)
    expect(data).toEqual([])
  })

  it('the MD must be someone else', async () => {
    const { secretary } = await startedSecretary()
    const { data: own } = await db.from('users').select('phone').eq('id', secretary.userId).single()
    expect(await saveMdDetails(db, secretary, validMd({ email: secretary.email.toUpperCase(), mobile: own!.phone }))).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { email: 'sameAsOwnEmail', mobile: 'sameAsOwnMobile' },
    })
    expect(await saveMdDetails(db, secretary, validMd({ namedInFormXii: false }))).toMatchObject({
      ok: false,
      fieldErrors: { namedInFormXii: 'mustConfirm' },
    })
  })

  it('submits a complete pack, emails the MD a link, and locks the pack', async () => {
    const { secretary, applicationId } = await startedSecretary()
    const mailer = new MemoryMailer()

    expect(await submitApplication(deps(mailer), secretary, { declaration: true })).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { documents: 'required', mdDetails: 'required' },
    })
    expect(await submitApplication(deps(mailer), secretary, { declaration: false })).toMatchObject({
      fieldErrors: { declaration: 'mustConfirm' },
    })

    for (const type of PACK_DOCUMENT_TYPES) {
      expect((await uploadAs(secretary, type, PDF)).ok).toBe(true)
    }
    const md = validMd()
    expect((await saveMdDetails(db, secretary, md)).ok).toBe(true)

    expect(await submitApplication(deps(mailer), secretary, { declaration: true })).toEqual({
      ok: true,
      data: { state: 'awaiting_md_confirmation' },
    })

    const { data: app } = await db
      .from('onboarding_applications')
      .select('state, submitted_at, md_phone')
      .eq('id', applicationId)
      .single()
    expect(app).toMatchObject({ state: 'awaiting_md_confirmation', md_phone: '+8801812345678' })
    expect(app!.submitted_at).not.toBeNull()

    // One email, to the MD, whose link token matches the stored hash.
    expect(mailer.sent).toHaveLength(1)
    expect(mailer.sent[0].to).toBe(md.email)
    const token = mailer.sent[0].text.match(/#token=([A-Za-z0-9_-]{43})/)?.[1]
    expect(token).toBeDefined()
    const { data: invites } = await db
      .from('invitations')
      .select('kind, email, token, token_hash, accepted_at, revoked_at')
      .eq('application_id', applicationId)
    expect(invites).toEqual([
      {
        kind: 'md_confirmation',
        email: md.email,
        token: null,
        token_hash: hashToken(token!),
        accepted_at: null,
        revoked_at: null,
      },
    ])

    // Nothing can change while the MD is asked, and it cannot be sent twice.
    const request = { documentType: 'form_xii', contentType: 'application/pdf', size: 100 }
    expect(await requestUpload(deps(), secretary, request)).toEqual({ ok: false, code: 'invalid_state' })
    expect(await saveMdDetails(db, secretary, validMd())).toEqual({ ok: false, code: 'invalid_state' })
    expect(await submitApplication(deps(mailer), secretary, { declaration: true })).toEqual({
      ok: false,
      code: 'invalid_state',
    })
    expect(mailer.sent).toHaveLength(1)
  })
})
