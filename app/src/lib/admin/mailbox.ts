import 'server-only';
import { ImapFlow } from 'imapflow';
import { createTransport } from 'nodemailer';

/**
 * Mailbox used for prospecting, separate from the service emails: Resend forbids cold outreach, and a complaint here
 * must never affect sign-up confirmations. Gmail by default, with an app password.
 */
export type OutgoingMail = { to: string; subject: string; text: string; html: string; headers?: Record<string, string> };
export type Mailbox = {
  send(mail: OutgoingMail): Promise<void>;
  /** For each address written to: did it answer, or did the message bounce? */
  check(contacts: { id: string; email: string; since: Date }[]): Promise<Map<string, 'replied' | 'bounced'>>;
};

const user = () => process.env.OUTREACH_USER?.trim() ?? '';
export const mailboxConfigured = () => Boolean(user() && process.env.OUTREACH_PASSWORD?.trim());
export const mailboxAddress = () => (mailboxConfigured() ? user() : null);
const auth = () => ({ user: user(), pass: process.env.OUTREACH_PASSWORD!.replace(/\s/g, '') });

export function realMailbox(): Mailbox {
  const transport = createTransport({ host: process.env.OUTREACH_SMTP_HOST?.trim() || 'smtp.gmail.com', port: 465, secure: true, auth: auth(), connectionTimeout: 10_000, socketTimeout: 15_000 });
  return {
    async send(mail) {
      await transport.sendMail({ from: { name: process.env.OUTREACH_NAME?.trim() || 'Margokit', address: user() }, ...mail });
    },
    async check(contacts) {
      const found = new Map<string, 'replied' | 'bounced'>();
      if (!contacts.length) return found;
      const client = new ImapFlow({ host: process.env.OUTREACH_IMAP_HOST?.trim() || 'imap.gmail.com', port: 993, secure: true, auth: auth(), logger: false });
      await client.connect();
      try {
        const lock = await client.getMailboxLock('INBOX', { readOnly: true });
        try {
          for (const c of contacts) {
            const domain = `@${c.email.split('@')[1]}`; // someone else in the company may answer
            const bounced = await client.search({ from: 'mailer-daemon', body: c.email, since: c.since }, { uid: true });
            const replied = await client.search({ from: domain, since: c.since }, { uid: true });
            // A search the server refused is not "no answer": stop here rather than follow up blindly
            if (!replied || !bounced) throw new Error('IMAP search failed');
            if (replied.length) found.set(c.id, 'replied');
            else if (bounced.length) found.set(c.id, 'bounced');
          }
        } finally {
          lock.release();
        }
      } finally {
        await client.logout().catch(() => undefined);
      }
      return found;
    },
  };
}
