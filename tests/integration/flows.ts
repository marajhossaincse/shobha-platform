// Shared set-ups that walk an application to a given point (service role).
// Not for Playwright: it loads server-only code.
import { DOCUMENT_BUCKET, PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { SupabaseDocumentStore } from '@/lib/server/adapters/document-store'
import { MemoryMailer } from '@/lib/server/adapters/mailer'
import { saveCompany } from '@/lib/server/onboarding/company'
import { confirmUpload, requestUpload } from '@/lib/server/onboarding/documents'
import { saveMdDetails, submitApplication } from '@/lib/server/onboarding/pack'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { visitorClient } from './helpers'
import { confirmedUser } from './users'

const db = getAdminClient()
const documents = new SupabaseDocumentStore(db)
export const PDF = new TextEncoder().encode('%PDF-1.7\n% md confirmation test\n')

export function deps(mailer: MemoryMailer, now = () => new Date()) {
  return { db, documents, mailer, now, appUrl: 'http://localhost:3000' }
}

export const tokenIn = (mailer: MemoryMailer) =>
  mailer.sent.at(-1)!.text.match(/\/onboarding\/md\/confirm#token=([A-Za-z0-9_-]{43})/)![1]

/** A Secretary-first application, submitted and waiting for this MD. */
export async function waitingForMd() {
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

