import { describe, expect, it } from 'vitest'
import { completedItems, missingDocuments, PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { displayFileName, sha256Hex, sniffContentType } from '@/lib/server/onboarding/file-check'
import { mdConfirmationEmail } from '@/lib/server/onboarding/emails'
import { uploadRequestSchema } from '@/lib/validations/onboarding'
import { parseInput } from '@/lib/validations/onboarding'

const bytes = (...b: number[]) => new Uint8Array(b)

describe('authorisation pack', () => {
  it('has seven files for six items (NID front and back)', () => {
    expect(PACK_DOCUMENT_TYPES).toHaveLength(7)
    expect(completedItems(new Set(['nid_front']))).not.toContain('nid')
    expect(completedItems(new Set(['nid_front', 'nid_back', 'form_xii']))).toEqual(['formXII', 'nid'])
    expect(missingDocuments(new Set(PACK_DOCUMENT_TYPES))).toEqual([])
  })
})

describe('file checks', () => {
  it('recognises PDF, PNG and JPEG by their first bytes only', () => {
    expect(sniffContentType(new TextEncoder().encode('%PDF-1.7\n'))).toBe('application/pdf')
    expect(sniffContentType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe('image/png')
    expect(sniffContentType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg')
    expect(sniffContentType(new TextEncoder().encode('<html><script>'))).toBeNull()
    expect(sniffContentType(new TextEncoder().encode('%PD'))).toBeNull()
    expect(sniffContentType(bytes())).toBeNull()
  })

  it('hashes with SHA-256', () => {
    expect(sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    )
  })

  it('cleans file names for display', () => {
    expect(displayFileName('C:\\fakepath\\board.pdf')).toBe('board.pdf')
    expect(displayFileName('../../etc/passwd')).toBe('passwd')
    expect(displayFileName('a\u0000b\u001fc.pdf')).toBe('abc.pdf')
    expect(displayFileName('   ')).toBe('document')
    expect(displayFileName('x'.repeat(300))).toHaveLength(200)
  })

  it('refuses wrong types and sizes before uploading', () => {
    const ok = { documentType: 'form_xii', contentType: 'application/pdf', size: 1000 }
    expect(parseInput(uploadRequestSchema, ok).ok).toBe(true)
    const bad = (patch: object) => {
      const r = parseInput(uploadRequestSchema, { ...ok, ...patch })
      return r.ok ? null : r.fieldErrors
    }
    expect(bad({ contentType: 'text/html' })).toEqual({ contentType: 'fileTypeWrong' })
    expect(bad({ size: 10 * 1024 * 1024 + 1 })).toEqual({ size: 'fileTooBig' })
    expect(bad({ size: 0 })).toEqual({ size: 'fileTooBig' })
    expect(bad({ documentType: 'moa' })).toEqual({ documentType: 'choiceInvalid' })
  })
})

describe('MD confirmation email', () => {
  it('is in English and Bangla, with the link and expiry date', () => {
    const email = mdConfirmationEmail({
      to: 'md@example.test',
      mdName: 'MD Name',
      secretaryName: 'Sec Name',
      companyName: 'Acme Limited',
      link: 'http://localhost:3000/onboarding/md/confirm#token=abc',
      expiresAt: new Date('2026-12-17T10:00:00Z'),
    })
    expect(email.subject).toBe('Please confirm Sec Name as Company Secretary of Acme Limited')
    expect(email.text).toContain('Dear MD Name')
    expect(email.text).toContain('প্রিয় MD Name')
    expect(email.text.match(/#token=abc/g)).toHaveLength(2)
    expect(email.text).toContain('17 December 2026')
    expect(email.text).not.toMatch(/\{\w+\}/)
  })
})
