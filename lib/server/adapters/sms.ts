// Outgoing SMS. Switched off until the founders can pay for a provider
// (zero-cost rule): phone numbers are collected but stay unverified.
//
// SMS_PROVIDER=off (default): send nothing, and say so in the log with the
//   number masked. Callers must not depend on SMS arriving.

import { maskBdMobile } from '@/lib/validations/phone'

export type Sms = {
  /** E.164, e.g. +8801712345678 */
  to: string
  text: string
}

export interface SmsSender {
  /** Whether messages actually reach phones. False while SMS is off. */
  readonly delivers: boolean
  send(sms: Sms): Promise<void>
}

export class DisabledSmsSender implements SmsSender {
  readonly delivers = false
  constructor(private readonly log: Pick<Console, 'info'> = console) {}

  async send(sms: Sms): Promise<void> {
    // The text is left out: it may hold a link or code.
    this.log.info(`[sms:off] not sent to ${maskBdMobile(sms.to)}`)
  }
}

/** Keeps messages in memory. For tests. */
export class MemorySmsSender implements SmsSender {
  readonly delivers = true
  readonly sent: Sms[] = []
  async send(sms: Sms): Promise<void> {
    this.sent.push(sms)
  }
}

export function smsSenderFromEnv(env: NodeJS.ProcessEnv = process.env): SmsSender {
  const provider = env.SMS_PROVIDER ?? 'off'
  if (provider === 'off') return new DisabledSmsSender()
  throw new Error(`Unknown SMS_PROVIDER: ${provider}`)
}
