// What every service returns. Server Actions pass it to the client as is:
// `code` is a key of dict.errors and `fieldErrors` values are keys of
// dict.validation, so the browser shows them in the visitor's language.
// Never put raw database or provider messages in a result.

import type { FieldErrors } from '@/lib/validations/onboarding'

export type ServiceErrorCode =
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'invalid_input'
  | 'invalid_state'
  | 'conflict'
  | 'rate_limited'
  | 'expired'
  | 'company_exists'
  | 'email_exists'
  | 'internal'

export type ServiceFailure = {
  ok: false
  code: ServiceErrorCode
  fieldErrors?: FieldErrors
}

export type ServiceResult<T = void> = { ok: true; data: T } | ServiceFailure

export const ok = <T>(data: T): ServiceResult<T> => ({ ok: true, data })
export const okVoid = (): ServiceResult<void> => ({ ok: true, data: undefined })

export const fail = (code: ServiceErrorCode): ServiceFailure => ({ ok: false, code })

export const invalidInput = (fieldErrors: FieldErrors): ServiceFailure => ({
  ok: false,
  code: 'invalid_input',
  fieldErrors,
})

/**
 * Thrown inside a service to stop with a known code. runService turns it into
 * a failure result; anything else thrown becomes `internal` and is logged.
 */
export class ServiceError extends Error {
  constructor(readonly code: ServiceErrorCode) {
    super(code)
    this.name = 'ServiceError'
  }
}

type Logger = Pick<Console, 'error'>

export async function runService<T>(
  name: string,
  body: () => Promise<ServiceResult<T>>,
  logger: Logger = console
): Promise<ServiceResult<T>> {
  try {
    return await body()
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code)
    // Log the error type and message only: rows and inputs may hold personal data.
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'non-error thrown'
    logger.error(`[service:${name}] ${detail}`)
    return fail('internal')
  }
}
