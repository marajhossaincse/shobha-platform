import 'server-only'

import { createHash } from 'node:crypto'
import type { UploadContentType } from '@/lib/onboarding/pack'

// The browser says what type a file is; the bytes say what it really is.
// Only the first bytes ("magic numbers") are checked: enough to stop, say, an
// HTML page renamed to .pdf from being stored and later opened by reviewers.

const SIGNATURES: { type: UploadContentType; bytes: number[] }[] = [
  { type: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] }, // %PDF-
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
]

export function sniffContentType(head: Uint8Array): UploadContentType | null {
  for (const { type, bytes } of SIGNATURES) {
    if (head.length >= bytes.length && bytes.every((b, i) => head[i] === b)) return type
  }
  return null
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

/**
 * The file name to show people: the browser's name without any folder part
 * or control characters, at most 200 characters. Never used to build a path.
 */
export function displayFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? ''
  const clean = base.replace(/[\u0000-\u001f\u007f]/g, '').trim()
  return (clean || 'document').slice(0, 200)
}
