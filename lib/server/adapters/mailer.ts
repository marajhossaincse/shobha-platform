// Outgoing email for invitations, MD confirmations and review outcomes.
// (Sign-up codes are sent by Supabase Auth itself, not through this.)
//
// MAIL_PROVIDER=mailpit (default outside production): deliver to the local
//   Supabase stack's Mailpit inbox (http://127.0.0.1:54324), where the
//   sign-up codes also arrive. Local addresses only.
// MAIL_PROVIDER=console: print the email to the server log. Development only:
//   the log then holds the recipient and the link.
// MAIL_PROVIDER=off: drop emails. For tests.
// A production provider (SMTP on a free tier) is chosen closer to launch.

export type Email = {
  to: string
  subject: string
  text: string
}

export interface Mailer {
  send(email: Email): Promise<void>
}

export class ConsoleMailer implements Mailer {
  constructor(private readonly log: Pick<Console, 'info'> = console) {}

  async send(email: Email): Promise<void> {
    this.log.info(
      ['[mail] ----------------------------------------',
        `To: ${email.to}`,
        `Subject: ${email.subject}`,
        '',
        email.text,
        '[mail] ----------------------------------------'].join('\n')
    )
  }
}

export class NullMailer implements Mailer {
  async send(): Promise<void> {}
}

/** Keeps sent emails in memory. For tests. */
export class MemoryMailer implements Mailer {
  readonly sent: Email[] = []
  async send(email: Email): Promise<void> {
    this.sent.push(email)
  }
}

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost'])

/** Sends to a local Mailpit through its HTTP API. Development only. */
export class MailpitMailer implements Mailer {
  constructor(
    private readonly baseUrl: string,
    private readonly from = 'SHOBHA <no-reply@shobha.local>'
  ) {
    if (!LOCAL_HOSTS.has(new URL(baseUrl).hostname)) {
      throw new Error('MailpitMailer only sends to a local Mailpit')
    }
  }

  async send(email: Email): Promise<void> {
    const match = this.from.match(/^(.*)<(.+)>$/)
    const res = await fetch(`${this.baseUrl.replace(/\/+$/, '')}/api/v1/send`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        From: { Name: match?.[1].trim() ?? '', Email: match?.[2] ?? this.from },
        To: [{ Email: email.to }],
        Subject: email.subject,
        Text: email.text,
      }),
    })
    if (!res.ok) throw new Error(`Mailpit refused the email (${res.status})`)
  }
}

export function mailerFromEnv(env: NodeJS.ProcessEnv = process.env): Mailer {
  const production = env.NODE_ENV === 'production'
  const provider = env.MAIL_PROVIDER ?? (production ? undefined : 'mailpit')
  switch (provider) {
    case 'mailpit':
      if (production) throw new Error('MAIL_PROVIDER=mailpit must not be used in production')
      return new MailpitMailer(env.MAILPIT_URL ?? 'http://127.0.0.1:54324')
    case 'console':
      if (env.NODE_ENV === 'production') {
        throw new Error('MAIL_PROVIDER=console must not be used in production')
      }
      return new ConsoleMailer()
    case 'off':
      return new NullMailer()
    case undefined:
      throw new Error('MAIL_PROVIDER must be set in production')
    default:
      throw new Error(`Unknown MAIL_PROVIDER: ${provider}`)
  }
}
