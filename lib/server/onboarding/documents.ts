import 'server-only'

import { randomUUID } from 'node:crypto'
import { MAX_UPLOAD_BYTES, PACK_DOCUMENT_TYPES, type PackDocumentType } from '@/lib/onboarding/pack'
import {
  confirmUploadSchema,
  parseInput,
  removeDocumentSchema,
  uploadRequestSchema,
} from '@/lib/validations/onboarding'
import { documentPath, type DocumentStore } from '../adapters/document-store'
import { writeAudit } from '../audit'
import type { Caller } from '../caller'
import { fail, invalidInput, ok, type ServiceResult } from '../result'
import type { AdminClient } from '../supabase/admin'
import { actorFor, getCurrentApplication, type CurrentApplication } from './application'
import { displayFileName, sha256Hex, sniffContentType } from './file-check'
import { authorise } from './permissions'

// Step 4 (Secretary): the authorisation pack.
//
// 1. requestUpload: the server picks the storage path and returns a one-time
//    signed upload URL. The browser never chooses where a file goes.
// 2. The browser uploads the file straight to storage.
// 3. confirmUpload: the server checks the file that actually arrived (size,
//    real type from its first bytes) and only then records it, replacing any
//    earlier file of the same type.

export type DocumentsDeps = { db: AdminClient; documents: DocumentStore }

export type UploadedDocument = {
  documentType: PackDocumentType
  fileName: string
  fileSize: number
  uploadedAt: string
}

async function editablePack(
  db: AdminClient,
  caller: Caller | null
): Promise<ServiceResult<CurrentApplication>> {
  if (!caller?.emailConfirmed) return fail('unauthenticated')
  const current = await getCurrentApplication(db, caller.userId)
  if (!current) return fail('not_found')
  const denied = authorise('upload_document', actorFor(caller, current), current.application.state)
  if (denied) return fail(denied)
  return ok(current)
}

function pathPattern(current: CurrentApplication, type: PackDocumentType): RegExp {
  const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
  return new RegExp(
    `^${current.company.id}/${current.application.id}/${type}-${uuid}\\.(pdf|jpg|png)$`
  )
}

export async function requestUpload(
  { db, documents }: DocumentsDeps,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<{ path: string; token: string }>> {
  const parsed = parseInput(uploadRequestSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)

  const pack = await editablePack(db, caller)
  if (!pack.ok) return pack
  const current = pack.data

  const path = documentPath(
    current.company.id,
    current.application.id,
    parsed.data.documentType,
    parsed.data.contentType,
    randomUUID()
  )
  const { token } = await documents.createUploadUrl(path)
  return ok({ path, token })
}

export async function confirmUpload(
  { db, documents }: DocumentsDeps,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<UploadedDocument>> {
  const parsed = parseInput(confirmUploadSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)
  const { documentType, path } = parsed.data

  const pack = await editablePack(db, caller)
  if (!pack.ok) return pack
  const current = pack.data

  // Only a path this server could have issued for this application and type.
  if (!pathPattern(current, documentType).test(path)) return fail('forbidden')

  const stored = await documents.stat(path)
  if (!stored) return fail('not_found')

  const reject = async (code: 'fileTooBig' | 'fileTypeWrong') => {
    await documents.remove([path])
    return invalidInput({ file: code })
  }
  if (stored.size > MAX_UPLOAD_BYTES) return reject('fileTooBig')

  const bytes = await documents.read(path)
  const realType = sniffContentType(bytes.subarray(0, 16))
  const expectedExt = path.slice(path.lastIndexOf('.') + 1)
  const extFor = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' } as const
  if (!realType || extFor[realType] !== expectedExt) return reject('fileTypeWrong')

  // Replace an earlier file of the same type: one current file per type.
  const { data: previous, error: previousError } = await db
    .from('documents')
    .select('id, file_path')
    .eq('application_id', current.application.id)
    .eq('document_type', documentType)
  if (previousError) throw previousError
  if (previous.length > 0) {
    const { error } = await db.from('documents').delete().in('id', previous.map((d) => d.id))
    if (error) throw error
  }

  const fileName = displayFileName(parsed.data.fileName)
  const { data: row, error } = await db
    .from('documents')
    .insert({
      company_id: current.company.id,
      application_id: current.application.id,
      document_type: documentType,
      file_name: fileName,
      file_path: path,
      file_size: bytes.byteLength,
      mime_type: realType,
      sha256: sha256Hex(bytes),
      uploaded_by: caller!.userId,
    })
    .select('created_at')
    .single()
  if (error) throw error

  const oldPaths = previous.map((d) => d.file_path).filter((p) => p !== path)
  if (oldPaths.length > 0) await documents.remove(oldPaths)

  await writeAudit(db, {
    actorId: caller!.userId,
    companyId: current.company.id,
    action: previous.length > 0 ? 'document.replaced' : 'document.uploaded',
    table: 'documents',
    recordId: current.application.id,
    details: { documentType },
  })

  return ok({ documentType, fileName, fileSize: bytes.byteLength, uploadedAt: row.created_at ?? new Date().toISOString() })
}

export async function removeDocument(
  { db, documents }: DocumentsDeps,
  caller: Caller | null,
  input: unknown
): Promise<ServiceResult<void>> {
  const parsed = parseInput(removeDocumentSchema, input)
  if (!parsed.ok) return invalidInput(parsed.fieldErrors)

  const pack = await editablePack(db, caller)
  if (!pack.ok) return pack
  const current = pack.data

  const { data: removed, error } = await db
    .from('documents')
    .delete()
    .eq('application_id', current.application.id)
    .eq('document_type', parsed.data.documentType)
    .select('file_path')
  if (error) throw error
  await documents.remove(removed.map((d) => d.file_path))

  if (removed.length > 0) {
    await writeAudit(db, {
      actorId: caller!.userId,
      companyId: current.company.id,
      action: 'document.removed',
      table: 'documents',
      recordId: current.application.id,
      details: { documentType: parsed.data.documentType },
    })
  }
  return ok(undefined)
}

/** The pack's current files, for the page and for submission checks. */
export async function listPackDocuments(
  db: AdminClient,
  applicationId: string
): Promise<UploadedDocument[]> {
  const { data, error } = await db
    .from('documents')
    .select('document_type, file_name, file_size, created_at')
    .eq('application_id', applicationId)
    .in('document_type', [...PACK_DOCUMENT_TYPES])
  if (error) throw error
  return data.map((d) => ({
    documentType: d.document_type as PackDocumentType,
    fileName: d.file_name,
    fileSize: d.file_size,
    uploadedAt: d.created_at ?? '',
  }))
}
