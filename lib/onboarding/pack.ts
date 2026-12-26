// The Secretary's authorisation pack. Safe to use in client and server code.
//
// The form shows six items; the NID item takes two files (front and back), so
// the database holds seven document types.

import type { DocumentType as PackItem } from '@/lib/types/onboarding'

export type PackDocumentType =
  | 'board_resolution'
  | 'certificate_of_incorporation'
  | 'form_xii'
  | 'moa_aoa'
  | 'schedule_x'
  | 'nid_front'
  | 'nid_back'

export const PACK_ITEMS: readonly { item: PackItem; files: readonly PackDocumentType[] }[] = [
  { item: 'boardResolution', files: ['board_resolution'] },
  { item: 'certificateOfIncorporation', files: ['certificate_of_incorporation'] },
  { item: 'formXII', files: ['form_xii'] },
  { item: 'moaAndAoa', files: ['moa_aoa'] },
  { item: 'scheduleX', files: ['schedule_x'] },
  { item: 'nid', files: ['nid_front', 'nid_back'] },
]

export const PACK_DOCUMENT_TYPES: readonly PackDocumentType[] = PACK_ITEMS.flatMap((i) => i.files)

/** The private storage bucket. The browser reaches it only through signed URLs. */
export const DOCUMENT_BUCKET = 'documents'

export const ALLOWED_UPLOAD_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const
export type UploadContentType = (typeof ALLOWED_UPLOAD_TYPES)[number]

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

/** Items whose files are all uploaded. */
export function completedItems(uploaded: ReadonlySet<string>): PackItem[] {
  return PACK_ITEMS.filter((i) => i.files.every((f) => uploaded.has(f))).map((i) => i.item)
}

export function missingDocuments(uploaded: ReadonlySet<string>): PackDocumentType[] {
  return PACK_DOCUMENT_TYPES.filter((t) => !uploaded.has(t))
}
