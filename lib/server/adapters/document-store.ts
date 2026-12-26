// Storage for statutory documents and NID scans, in the private `documents`
// bucket. The browser never gets direct access: it receives a one-time signed
// upload URL, and short-lived signed download URLs for viewing.

import {
  ALLOWED_UPLOAD_TYPES,
  DOCUMENT_BUCKET,
  MAX_UPLOAD_BYTES,
} from '@/lib/onboarding/pack'
import type { AdminClient } from '../supabase/admin'

export { DOCUMENT_BUCKET }
export const MAX_DOCUMENT_BYTES = MAX_UPLOAD_BYTES
export const ALLOWED_DOCUMENT_TYPES = ALLOWED_UPLOAD_TYPES
export const DOWNLOAD_URL_TTL_SECONDS = 5 * 60

export type StoredFile = { size: number; contentType: string }

export interface DocumentStore {
  /** A URL the browser can upload one file to, at exactly this path. */
  createUploadUrl(path: string): Promise<{ signedUrl: string; token: string }>
  /** A URL to view the file, valid for DOWNLOAD_URL_TTL_SECONDS. */
  createDownloadUrl(path: string): Promise<string>
  /** What is stored at the path, or null if nothing is. */
  stat(path: string): Promise<StoredFile | null>
  /** The file's bytes (files are at most MAX_DOCUMENT_BYTES). */
  read(path: string): Promise<Uint8Array>
  remove(paths: string[]): Promise<void>
}

export class SupabaseDocumentStore implements DocumentStore {
  constructor(private readonly db: AdminClient) {}

  private get bucket() {
    return this.db.storage.from(DOCUMENT_BUCKET)
  }

  async createUploadUrl(path: string) {
    const { data, error } = await this.bucket.createSignedUploadUrl(path)
    if (error) throw error
    return { signedUrl: data.signedUrl, token: data.token }
  }

  async createDownloadUrl(path: string) {
    const { data, error } = await this.bucket.createSignedUrl(path, DOWNLOAD_URL_TTL_SECONDS)
    if (error) throw error
    return data.signedUrl
  }

  async stat(path: string) {
    const { data: exists, error: existsError } = await this.bucket.exists(path)
    if (existsError && exists !== false) throw existsError
    if (!exists) return null

    const { data, error } = await this.bucket.info(path)
    if (error) throw error
    return { size: data.size ?? 0, contentType: data.contentType ?? '' }
  }

  async read(path: string) {
    const { data, error } = await this.bucket.download(path)
    if (error) throw error
    return new Uint8Array(await data.arrayBuffer())
  }

  async remove(paths: string[]) {
    if (paths.length === 0) return
    const { error } = await this.bucket.remove(paths)
    if (error) throw error
  }
}

/** In-memory store. For tests. */
export class MemoryDocumentStore implements DocumentStore {
  readonly files = new Map<string, StoredFile>()
  readonly bytes = new Map<string, Uint8Array>()
  readonly removed: string[] = []

  async createUploadUrl(path: string) {
    return { signedUrl: `memory://upload/${path}`, token: `token-for-${path}` }
  }

  async createDownloadUrl(path: string) {
    return `memory://download/${path}`
  }

  async stat(path: string) {
    return this.files.get(path) ?? null
  }

  async read(path: string) {
    const bytes = this.bytes.get(path)
    if (!bytes) throw new Error(`No file at ${path}`)
    return bytes
  }

  async remove(paths: string[]) {
    for (const path of paths) {
      this.files.delete(path)
      this.bytes.delete(path)
      this.removed.push(path)
    }
  }
}

/**
 * Where a file lives in the bucket: <company>/<application>/<type>-<random>.<ext>.
 * Built on the server only; the browser's file name is never part of it.
 */
export function documentPath(
  companyId: string,
  applicationId: string,
  documentType: string,
  contentType: (typeof ALLOWED_DOCUMENT_TYPES)[number],
  randomId: string
): string {
  const ext = contentType === 'application/pdf' ? 'pdf' : contentType === 'image/png' ? 'png' : 'jpg'
  return `${companyId}/${applicationId}/${documentType}-${randomId}.${ext}`
}
