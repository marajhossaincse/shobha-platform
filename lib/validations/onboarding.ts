// Input schemas for the sign-up steps. Safe to use in client and server code.
//
// Every error message is a key of dict.validation (see ValidationCode), so the
// form shows it in the visitor's language. The server parses the same schemas
// again: the browser's checks are a convenience, not a guarantee.

import * as z from 'zod'
import {
  ALLOWED_UPLOAD_TYPES,
  MAX_UPLOAD_BYTES,
  PACK_DOCUMENT_TYPES,
  type PackDocumentType,
} from '@/lib/onboarding/pack'
import { failedPasswordRules } from './password'
import { normaliseBdMobile } from './phone'

export type ValidationCode =
  | 'required'
  | 'tooLong'
  | 'emailInvalid'
  | 'mobileInvalid'
  | 'passwordWeak'
  | 'passwordsMismatch'
  | 'mustAgree'
  | 'mustConfirm'
  | 'rjscInvalid'
  | 'dateInvalid'
  | 'dateInFuture'
  | 'choiceInvalid'
  | 'sameAsOwnEmail'
  | 'codeInvalid'
  | 'codeWrong'
  | 'sameAsOwnMobile'
  | 'fileTooBig'
  | 'fileTypeWrong'

const code = (c: ValidationCode) => ({ error: c })

const LIMITS = {
  name: 120,
  email: 254,
  companyName: 200,
  address: 500,
  note: 1000,
} as const

const requiredText = (max: number) =>
  z
    .string(code('required'))
    .trim()
    .min(1, code('required'))
    .max(max, code('tooLong'))

const email = z
  .string(code('emailInvalid'))
  .trim()
  .toLowerCase()
  .max(LIMITS.email, code('tooLong'))
  .pipe(z.email(code('emailInvalid')))

const bdMobile = z
  .string(code('mobileInvalid'))
  .transform((value, ctx) => {
    const normalised = normaliseBdMobile(value)
    if (!normalised) {
      ctx.addIssue({ code: 'custom', message: 'mobileInvalid' })
      return z.NEVER
    }
    return normalised
  })

const mustBeTrue = (c: ValidationCode) =>
  z.literal(true, code(c))

type Raw = Record<string, unknown>
const rawOf = (payload: { value: unknown }): Raw =>
  payload.value && typeof payload.value === 'object' ? (payload.value as Raw) : {}
const str = (value: unknown): string => (typeof value === 'string' ? value : '')

// ---------------------------------------------------------------------------
// Step 1: account
// ---------------------------------------------------------------------------
export const accountSchema = z
  .object({
    role: z.enum(['secretary', 'md'], code('choiceInvalid')),
    fullName: requiredText(LIMITS.name),
    email,
    mobile: bdMobile,
    password: z.string(code('passwordWeak')).max(128, code('tooLong')),
    confirmPassword: z.string(code('passwordsMismatch')),
    agreedToTerms: mustBeTrue('mustAgree'),
    // Only the Secretary confirms authority at sign-up; the MD's role is
    // proved by Form XII.
    authorisedToAct: z.boolean().optional(),
  })
  // Cross-field checks. `when` makes each run even if other fields failed, so
  // the form shows every problem at once. They read the raw input, so they
  // guard their own field types.
  .refine(
    (data) => {
      const raw = data as unknown as Raw
      return (
        failedPasswordRules(str(raw.password), { fullName: str(raw.fullName), email: str(raw.email) })
          .length === 0
      )
    },
    { path: ['password'], error: 'passwordWeak', when: (p) => typeof rawOf(p).password === 'string' }
  )
  .refine((data) => (data as unknown as Raw).password === (data as unknown as Raw).confirmPassword, {
    path: ['confirmPassword'],
    error: 'passwordsMismatch',
    when: (p) => typeof rawOf(p).confirmPassword === 'string',
  })
  .refine((data) => (data as unknown as Raw).authorisedToAct === true, {
    path: ['authorisedToAct'],
    error: 'mustConfirm',
    when: (p) => rawOf(p).role === 'secretary',
  })
export type AccountInput = z.input<typeof accountSchema>
export type Account = z.output<typeof accountSchema>

// ---------------------------------------------------------------------------
// Step 2: email code
// ---------------------------------------------------------------------------
export const emailCodeSchema = z.object({
  code: z
    .string(code('codeInvalid'))
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6}$/, code('codeInvalid'))),
})

// ---------------------------------------------------------------------------
// Step 3: company
// ---------------------------------------------------------------------------

/** Upper case, no spaces. "c-123456 / 2021" -> "C-123456/2021". */
export function normaliseRjscNumber(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase()
}

// Not a strict RJSC pattern on purpose: older and regional registrations use
// other shapes than the C-123456/2021 example.
const rjscNumber = z
  .string(code('rjscInvalid'))
  .transform(normaliseRjscNumber)
  .pipe(
    z
      .string()
      .min(3, code('rjscInvalid'))
      .max(40, code('rjscInvalid'))
      .regex(/^[A-Z0-9][A-Z0-9\-/()]*$/, code('rjscInvalid'))
      .regex(/\d/, code('rjscInvalid'))
  )

/** Today's date in Dhaka (UTC+6, no daylight saving) as YYYY-MM-DD. */
export function todayInDhaka(now: Date = new Date()): string {
  return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

const pastDate = z
  .iso.date(code('dateInvalid'))
  .refine((value) => value <= todayInDhaka(), code('dateInFuture'))

export const COMPANY_TYPES = ['private', 'public', 'listed'] as const

export const companySchema = z.object({
  name: requiredText(LIMITS.companyName),
  registrationNumber: rjscNumber,
  incorporationDate: pastDate,
  companyType: z.enum(COMPANY_TYPES, code('choiceInvalid')),
  registeredAddress: requiredText(LIMITS.address),
})
export type CompanyInput = z.input<typeof companySchema>
export type Company = z.output<typeof companySchema>

// ---------------------------------------------------------------------------
// Step 4: the other party
// ---------------------------------------------------------------------------

// Secretary-first: the MD as named in Form XII. Email is required while email
// is the only way to reach the MD (no SMS yet).
export const mdDetailsSchema = z.object({
  fullName: requiredText(LIMITS.name),
  email,
  mobile: bdMobile,
  namedInFormXii: mustBeTrue('mustConfirm'),
})
export type MdDetails = z.output<typeof mdDetailsSchema>

// MD-first: the Secretary to invite.
export const secretaryDetailsSchema = z.object({
  fullName: requiredText(LIMITS.name),
  email,
  mobile: bdMobile,
})
export type SecretaryDetails = z.output<typeof secretaryDetailsSchema>

/** The person invited or confirming must not be the person signing up. */
export function differentPerson(ownEmail: string, otherEmail: string): boolean {
  return ownEmail.trim().toLowerCase() !== otherEmail.trim().toLowerCase()
}

// ---------------------------------------------------------------------------
// Step 4: document uploads and submission
// ---------------------------------------------------------------------------
const packDocumentType = z.enum(
  PACK_DOCUMENT_TYPES as [PackDocumentType, ...PackDocumentType[]],
  code('choiceInvalid')
)

/** Asking for an upload URL: what the browser says it is about to send. */
export const uploadRequestSchema = z.object({
  documentType: packDocumentType,
  contentType: z.enum(ALLOWED_UPLOAD_TYPES, code('fileTypeWrong')),
  size: z
    .number(code('fileTooBig'))
    .int(code('fileTooBig'))
    .positive(code('fileTooBig'))
    .max(MAX_UPLOAD_BYTES, code('fileTooBig')),
})

/** After the upload: which file to record. The server checks the file itself. */
export const confirmUploadSchema = z.object({
  documentType: packDocumentType,
  path: z.string(code('required')).min(1, code('required')).max(300, code('tooLong')),
  fileName: z.string(code('required')).trim().min(1, code('required')).max(255, code('tooLong')),
})

export const removeDocumentSchema = z.object({ documentType: packDocumentType })

export const submitSchema = z.object({ declaration: mustBeTrue('mustConfirm') })

// ---------------------------------------------------------------------------
// Reviews and declines
// ---------------------------------------------------------------------------
export const reasonSchema = z.object({
  reason: requiredText(LIMITS.note),
})

// ---------------------------------------------------------------------------
// Turning a parse result into field codes
// ---------------------------------------------------------------------------
export type FieldErrors = Record<string, ValidationCode>

const KNOWN_CODES = new Set<string>([
  'required', 'tooLong', 'emailInvalid', 'mobileInvalid', 'passwordWeak',
  'passwordsMismatch', 'mustAgree', 'mustConfirm', 'rjscInvalid', 'dateInvalid',
  'dateInFuture', 'choiceInvalid', 'sameAsOwnEmail', 'codeInvalid', 'codeWrong', 'sameAsOwnMobile', 'fileTooBig', 'fileTypeWrong',
] satisfies ValidationCode[])

/** First error per field. Unknown messages (Zod defaults) become `required`. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const result: FieldErrors = {}
  for (const issue of error.issues) {
    const field = issue.path.join('.') || '_form'
    if (field in result) continue
    result[field] = (KNOWN_CODES.has(issue.message) ? issue.message : 'required') as ValidationCode
  }
  return result
}

export type Parsed<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors }

export function parseInput<S extends z.ZodType>(schema: S, input: unknown): Parsed<z.output<S>> {
  const result = schema.safeParse(input)
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, fieldErrors: toFieldErrors(result.error) }
}
