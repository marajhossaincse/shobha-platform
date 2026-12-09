// Outgoing email for invitations, MD confirmations and review outcomes.
// (Sign-up codes are sent by Supabase Auth itself, not through this.)
//
// MAIL_PROVIDER=console (default): print the email to the server log. Use in
//   development only: the log then holds the recipient and the link.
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

export function mailerFromEnv(env: NodeJS.ProcessEnv = process.env): Mailer {
  const provider = env.MAIL_PROVIDER ?? 'console'
  switch (provider) {
    case 'console':
      if (env.NODE_ENV === 'production') {
        throw new Error('MAIL_PROVIDER=console must not be used in production')
      }
      return new ConsoleMailer()
    case 'off':
      return new NullMailer()
    default:
      throw new Error(`Unknown MAIL_PROVIDER: ${provider}`)
  }
}
