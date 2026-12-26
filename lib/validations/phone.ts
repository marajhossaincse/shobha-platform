// Bangladesh mobile numbers. Safe to use in client and server code.
//
// Accepted input: 01XXXXXXXXX, 8801XXXXXXXXX or +8801XXXXXXXXX, with optional
// spaces, dashes, dots or brackets. Also 1XXXXXXXXX, which is what people type
// after the fixed +880 box on the sign-up form. The operator digit after "01"
// is 3-9.
// Stored form: E.164, +8801XXXXXXXXX.

const LOCAL_MOBILE = /^01[3-9]\d{8}$/

export function normaliseBdMobile(input: string): string | null {
  const compact = input.replace(/[\s\-.()]/g, '')
  const local = compact.startsWith('+880')
    ? '0' + compact.slice(4)
    : compact.startsWith('880')
      ? '0' + compact.slice(3)
      : /^1\d{9}$/.test(compact)
        ? '0' + compact
        : compact
  return LOCAL_MOBILE.test(local) ? '+88' + local : null
}

/** +8801712345678 -> +880 17•• •••678, for logs and confirmation screens. */
export function maskBdMobile(e164: string): string {
  if (!/^\+8801\d{9}$/.test(e164)) return '•••'
  return `+880 ${e164.slice(4, 6)}•• •••${e164.slice(-3)}`
}
