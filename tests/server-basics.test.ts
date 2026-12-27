import { describe, expect, it, vi } from 'vitest'
import { documentPath, MemoryDocumentStore } from '@/lib/server/adapters/document-store'
import { MailpitMailer, mailerFromEnv, MemoryMailer, SmtpMailer } from '@/lib/server/adapters/mailer'
import { DisabledSmsSender, smsSenderFromEnv } from '@/lib/server/adapters/sms'
import { fail, ok, runService, ServiceError, type ServiceErrorCode } from '@/lib/server/result'
import { createToken, hashToken, looksLikeToken, tokenExpiry } from '@/lib/server/tokens'
import { dictionaries } from '@/lib/i18n/dictionaries'
import type { ValidationCode } from '@/lib/validations/onboarding'

describe('tokens', () => {
  it('creates unguessable tokens and stores only their hash', () => {
    const a = createToken()
    const b = createToken()
    expect(a.token).not.toBe(b.token)
    expect(looksLikeToken(a.token)).toBe(true)
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/)
    expect(a.hash).toBe(hashToken(a.token))
    expect(a.hash).not.toContain(a.token)
  })

  it('rejects malformed tokens before any lookup', () => {
    for (const value of ['', 'short', 'x'.repeat(43) + '!', null, 42, 'a'.repeat(44)]) {
      expect(looksLikeToken(value)).toBe(false)
    }
  })

  it('expires links after 7 days', () => {
    expect(tokenExpiry(new Date('2026-12-09T00:00:00Z')).toISOString()).toBe('2026-12-16T00:00:00.000Z')
  })
})

describe('runService', () => {
  it('passes results through and maps ServiceError to its code', async () => {
    expect(await runService('t', async () => ok(1))).toEqual({ ok: true, data: 1 })
    expect(
      await runService('t', async () => {
        throw new ServiceError('forbidden')
      })
    ).toEqual(fail('forbidden'))
  })

  it('hides unexpected errors from the caller and logs only the message', async () => {
    const logger = { error: vi.fn() }
    const result = await runService(
      't',
      async () => {
        throw Object.assign(new Error('duplicate key'), { details: 'Key (email)=(someone@example.com)' })
      },
      logger
    )
    expect(result).toEqual({ ok: false, code: 'internal' })
    expect(logger.error).toHaveBeenCalledTimes(1)
    expect(logger.error.mock.calls[0][0]).toBe('[service:t] Error: duplicate key')
  })
})

describe('adapters', () => {
  it('SMS is off by default and never logs the full number or text', async () => {
    const log = { info: vi.fn() }
    const sms = new DisabledSmsSender(log)
    expect(sms.delivers).toBe(false)
    await sms.send({ to: '+8801712345678', text: 'Your link: https://example.test/secret' })
    const line = log.info.mock.calls[0][0] as string
    expect(line).not.toContain('12345678')
    expect(line).not.toContain('secret')
    expect(smsSenderFromEnv({ NODE_ENV: 'test' }).delivers).toBe(false)
    expect(() => smsSenderFromEnv({ NODE_ENV: 'test', SMS_PROVIDER: 'twilio' })).toThrow()
  })

  it('refuses the console mailer in production', () => {
    expect(() => mailerFromEnv({ NODE_ENV: 'production' })).toThrow()
    expect(() => mailerFromEnv({ NODE_ENV: 'development', MAIL_PROVIDER: 'nope' })).toThrow()
    expect(mailerFromEnv({ NODE_ENV: 'production', MAIL_PROVIDER: 'off' })).toBeDefined()
    expect(() => mailerFromEnv({ NODE_ENV: 'production', MAIL_PROVIDER: 'mailpit' })).toThrow()
    expect(() => mailerFromEnv({ NODE_ENV: 'development', MAILPIT_URL: 'https://mail.example.com' })).toThrow()
    expect(mailerFromEnv({ NODE_ENV: 'development' })).toBeInstanceOf(MailpitMailer)
  })

  it('the SMTP mailer needs every setting and names the missing ones', () => {
    const env = {
      NODE_ENV: 'production',
      MAIL_PROVIDER: 'smtp',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USER: 'user',
      SMTP_PASS: 'not-a-real-value',
      MAIL_FROM: 'SHOBHA <hello@example.com>',
    } as const
    expect(mailerFromEnv(env)).toBeInstanceOf(SmtpMailer)
    expect(() => mailerFromEnv({ ...env, SMTP_PASS: '', MAIL_FROM: undefined })).toThrow('SMTP_PASS, MAIL_FROM')
    expect(() => mailerFromEnv({ ...env, SMTP_PORT: '25' })).toThrow('465 or 587')
  })

  it('the SMTP mailer sends one plain-text email and hides addresses in errors', async () => {
    const settings = { host: 'h', port: 587, user: 'u', pass: 'p', from: 'SHOBHA <hello@example.com>' }
    const sent: unknown[] = []
    const email = { to: 'a@example.com', subject: 's', text: 't' }
    await new SmtpMailer(settings, { sendMail: async (m: unknown) => void sent.push(m) } as never).send(email)
    expect(sent).toEqual([{ from: settings.from, to: { name: '', address: 'a@example.com' }, subject: 's', text: 't' }])

    const refused = Object.assign(new Error('550 a@example.com rejected'), { code: 'EENVELOPE' })
    const failing = new SmtpMailer(settings, { sendMail: async () => Promise.reject(refused) } as never)
    await expect(failing.send(email)).rejects.toThrow(/^SMTP send failed \(EENVELOPE\)$/)
  })

  it('memory adapters record what they were given', async () => {
    const mailer = new MemoryMailer()
    await mailer.send({ to: 'a@example.com', subject: 's', text: 't' })
    expect(mailer.sent).toHaveLength(1)

    const store = new MemoryDocumentStore()
    store.files.set('c/a/x.pdf', { size: 10, contentType: 'application/pdf' })
    expect(await store.stat('c/a/x.pdf')).toEqual({ size: 10, contentType: 'application/pdf' })
    await store.remove(['c/a/x.pdf'])
    expect(await store.stat('c/a/x.pdf')).toBeNull()
  })

  it('builds storage paths from server values only', () => {
    expect(documentPath('c1', 'a1', 'form_xii', 'application/pdf', 'r1')).toBe('c1/a1/form_xii-r1.pdf')
    expect(documentPath('c1', 'a1', 'nid_front', 'image/jpeg', 'r2')).toBe('c1/a1/nid_front-r2.jpg')
  })
})

describe('every error code has text in both languages', () => {
  const serviceCodes: ServiceErrorCode[] = [
    'unauthenticated', 'forbidden', 'not_found', 'invalid_input', 'invalid_state', 'conflict',
    'rate_limited', 'expired', 'company_exists', 'email_exists', 'internal',
  ]
  const validationCodes: ValidationCode[] = [
    'required', 'tooLong', 'emailInvalid', 'mobileInvalid', 'passwordWeak', 'passwordsMismatch',
    'mustAgree', 'mustConfirm', 'rjscInvalid', 'dateInvalid', 'dateInFuture', 'choiceInvalid',
    'sameAsOwnEmail', 'codeInvalid', 'codeWrong', 'sameAsOwnMobile', 'fileTooBig', 'fileTypeWrong',
  ]

  for (const locale of ['en', 'bn'] as const) {
    it(locale, () => {
      const dict = dictionaries[locale]
      for (const code of serviceCodes) {
        expect((dict.errors as Record<string, string>)[code], code).toBeTruthy()
      }
      for (const code of validationCodes) {
        expect(dict.validation[code], code).toBeTruthy()
      }
    })
  }
})
