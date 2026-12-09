import { describe, expect, it } from 'vitest'
import {
  accountSchema,
  companySchema,
  differentPerson,
  emailCodeSchema,
  mdDetailsSchema,
  parseInput,
  todayInDhaka,
  type AccountInput,
} from '@/lib/validations/onboarding'
import { failedPasswordRules } from '@/lib/validations/password'
import { maskBdMobile, normaliseBdMobile } from '@/lib/validations/phone'

describe('Bangladesh mobile numbers', () => {
  it.each([
    ['01712345678', '+8801712345678'],
    ['+8801712345678', '+8801712345678'],
    ['8801912345678', '+8801912345678'],
    ['017-1234 5678', '+8801712345678'],
    ['(+880) 1312-345678', '+8801312345678'],
    ['1712-345678', '+8801712345678'],
  ])('accepts %s', (input, expected) => {
    expect(normaliseBdMobile(input)).toBe(expected)
  })

  it.each(['', '0171234567', '017123456789', '01212345678', '1212345678', '171234567', '+61412345678', 'abc', '+880 2 9123456'])(
    'rejects %s',
    (input) => {
      expect(normaliseBdMobile(input)).toBeNull()
    }
  )

  it('masks numbers for logs', () => {
    expect(maskBdMobile('+8801712345678')).toBe('+880 17•• •••678')
    expect(maskBdMobile('not a number')).toBe('•••')
  })
})

describe('password rules', () => {
  const me = { fullName: 'Rahima Akter', email: 'rahima.akter@example.com' }

  it('accepts a strong password', () => {
    expect(failedPasswordRules('Correct-Horse-42', me)).toEqual([])
  })

  it('reports each failed rule', () => {
    expect(failedPasswordRules('short', me)).toEqual(['minLength', 'number', 'capital'])
  })

  it.each(['Rahima2026Pass', 'MyAKTER-2026x', 'rahima.akterX1'])('blocks a password containing the name or email: %s', (pw) => {
    expect(failedPasswordRules(pw, me)).toContain('notNameOrEmail')
  })

  it('does not block short name parts', () => {
    expect(failedPasswordRules('Mdx-Strong-2026', { fullName: 'Md Ali', email: 'md@example.com' })).toEqual([])
  })
})

describe('account schema', () => {
  const valid: AccountInput = {
    role: 'secretary',
    fullName: '  Rahima Akter ',
    email: ' Rahima@Example.COM ',
    mobile: '01712345678',
    password: 'Correct-Horse-42',
    confirmPassword: 'Correct-Horse-42',
    agreedToTerms: true,
    authorisedToAct: true,
  }

  it('normalises valid input', () => {
    const result = parseInput(accountSchema, valid)
    expect(result).toMatchObject({
      ok: true,
      data: { fullName: 'Rahima Akter', email: 'rahima@example.com', mobile: '+8801712345678' },
    })
  })

  it('returns one code per field', () => {
    const result = parseInput(accountSchema, {
      ...valid,
      fullName: ' ',
      email: 'nope',
      mobile: '123',
      password: 'weak',
      confirmPassword: 'other',
      agreedToTerms: false,
      authorisedToAct: false,
    })
    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        fullName: 'required',
        email: 'emailInvalid',
        mobile: 'mobileInvalid',
        agreedToTerms: 'mustAgree',
        password: 'passwordWeak',
        confirmPassword: 'passwordsMismatch',
        authorisedToAct: 'mustConfirm',
      },
    })
  })

  it('does not ask the MD to confirm authority at sign-up', () => {
    const result = parseInput(accountSchema, { ...valid, role: 'md', authorisedToAct: undefined })
    expect(result.ok).toBe(true)
  })

  it('rejects unknown roles and missing fields without crashing', () => {
    expect(parseInput(accountSchema, { ...valid, role: 'director' })).toMatchObject({
      ok: false,
      fieldErrors: { role: 'choiceInvalid' },
    })
    expect(parseInput(accountSchema, null)).toMatchObject({ ok: false })
    expect(parseInput(accountSchema, {})).toMatchObject({ ok: false })
  })
})

describe('company schema', () => {
  const valid = {
    name: 'Example Textiles Limited',
    registrationNumber: ' c-123456 / 2021 ',
    incorporationDate: '2021-03-15',
    companyType: 'private',
    registeredAddress: 'House 1, Road 2, Dhaka',
  }

  it('normalises the RJSC number', () => {
    expect(parseInput(companySchema, valid)).toMatchObject({
      ok: true,
      data: { registrationNumber: 'C-123456/2021' },
    })
  })

  it.each(['C-12345(1234)/2005', 'CHC-1234/2010', '123456'])('accepts RJSC shape %s', (number) => {
    expect(parseInput(companySchema, { ...valid, registrationNumber: number }).ok).toBe(true)
  })

  it.each(['', 'AB', 'C-ABC/XYZ', 'C-123;DROP', '-123456'])('rejects RJSC shape "%s"', (number) => {
    expect(parseInput(companySchema, { ...valid, registrationNumber: number })).toMatchObject({
      ok: false,
      fieldErrors: { registrationNumber: 'rjscInvalid' },
    })
  })

  it('rejects impossible and future dates', () => {
    expect(parseInput(companySchema, { ...valid, incorporationDate: '2021-02-30' })).toMatchObject({
      fieldErrors: { incorporationDate: 'dateInvalid' },
    })
    expect(parseInput(companySchema, { ...valid, incorporationDate: '15/03/2021' })).toMatchObject({
      fieldErrors: { incorporationDate: 'dateInvalid' },
    })
    expect(parseInput(companySchema, { ...valid, incorporationDate: '2999-01-01' })).toMatchObject({
      fieldErrors: { incorporationDate: 'dateInFuture' },
    })
  })

  it('works out today in Dhaka time', () => {
    // 20:00 UTC on 8 December is 02:00 on 9 December in Dhaka.
    expect(todayInDhaka(new Date('2026-12-08T20:00:00Z'))).toBe('2026-12-09')
    expect(todayInDhaka(new Date('2026-12-08T17:59:00Z'))).toBe('2026-12-08')
  })
})

describe('MD details and codes', () => {
  it('requires the MD email and the Form XII confirmation', () => {
    expect(
      parseInput(mdDetailsSchema, { fullName: 'A Rahman', email: '', mobile: '01812345678', namedInFormXii: false })
    ).toMatchObject({ ok: false, fieldErrors: { email: 'emailInvalid', namedInFormXii: 'mustConfirm' } })
  })

  it('tells people apart by email, ignoring case', () => {
    expect(differentPerson('a@example.com', ' A@Example.com ')).toBe(false)
    expect(differentPerson('a@example.com', 'b@example.com')).toBe(true)
  })

  it('accepts a 6-digit code with spaces', () => {
    expect(parseInput(emailCodeSchema, { code: '123 456' })).toEqual({ ok: true, data: { code: '123456' } })
    expect(parseInput(emailCodeSchema, { code: '12345' })).toMatchObject({ fieldErrors: { code: 'codeInvalid' } })
    expect(parseInput(emailCodeSchema, { code: '১২৩৪৫৬' })).toMatchObject({ ok: false })
  })
})
