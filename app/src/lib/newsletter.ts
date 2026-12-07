import 'server-only';
import { ObjectId } from 'mongodb';
import { mongoClient } from './db';
import { env } from './env';
import { newsletterEmail, type NewsletterContent } from './email';
import { unsubscribeUrl } from './onboarding';

/**
 * Newsletter: opt-in only (box left unticked at sign-up, choice in Settings → Account, one dashboard
 * question for accounts created before). Stored on the user with its proof:
 *   newsletter: { on: boolean, at: Date, source: 'signup' | 'settings' | 'dashboard' | 'unsubscribe' }
 * No value = never asked.
 */
export type NewsletterSource = 'signup' | 'settings' | 'dashboard' | 'unsubscribe';
export type NewsletterChoice = { on: boolean; at: Date; source: NewsletterSource };
export type Audience = 'fr' | 'en' | 'ar' | 'all';

const users = () => mongoClient().db().collection('user');

export async function setNewsletter(userId: string, on: boolean, source: NewsletterSource): Promise<void> {
  if (!ObjectId.isValid(userId)) return;
  await users().updateOne({ _id: new ObjectId(userId) }, { $set: { newsletter: { on, at: new Date(), source } } });
}

export async function newsletterOf(userId: string): Promise<NewsletterChoice | null> {
  if (!ObjectId.isValid(userId)) return null;
  const u = await users().findOne({ _id: new ObjectId(userId) }, { projection: { newsletter: 1 } });
  return (u?.newsletter as NewsletterChoice | undefined) ?? null;
}

/** Subscribers who haven't received this mailing yet (`key`), so a send can be resumed without doubles. */
export function audienceFilter(audience: Audience, key?: string) {
  return {
    'newsletter.on': true,
    emailVerified: true,
    ...(audience === 'all' ? {} : audience === 'en' ? { uiLocale: { $nin: ['fr', 'ar'] } } : { uiLocale: audience }),
    ...(key ? { newsletterSent: { $ne: key } } : {}),
  };
}

export async function countAudience(audience: Audience, key?: string): Promise<number> {
  return users().countDocuments(audienceFilter(audience, key));
}

type Recipient = { _id: ObjectId; email: string; uiLocale?: string };

/** Resend batch API: up to 100 emails per call (keeps well under the 2 requests/second limit). */
async function sendBatch(emails: ReturnType<typeof newsletterEmail>[]) {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY) {
    for (const e of emails) console.info(`\n[newsletter] to=${e.to}\nsubject=${e.subject}\n${e.text}\n`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(emails.map((e) => ({ from: EMAIL_FROM, to: e.to, subject: e.subject, html: e.html, text: e.text, headers: e.headers }))),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

/**
 * Sends one mailing to the audience, marking each recipient (newsletterSent) so nobody gets it twice.
 * Stops after `max` recipients (serverless time limit): calling it again continues where it stopped.
 */
export async function sendNewsletter(content: NewsletterContent, key: string, audience: Audience, site: string, max = 1000): Promise<{ sent: number; left: number }> {
  let sent = 0;
  while (sent < max) {
    const batch = await users()
      .find(audienceFilter(audience, key))
      .project<Recipient>({ email: 1, uiLocale: 1 })
      .limit(Math.min(100, max - sent))
      .toArray();
    if (!batch.length) break;
    await sendBatch(batch.map((u) => newsletterEmail(content, u.email, site, unsubscribeUrl(site, String(u._id), content.lang, 'news'))));
    await users().updateMany({ _id: { $in: batch.map((u) => u._id) } }, { $addToSet: { newsletterSent: key } });
    sent += batch.length;
  }
  return { sent, left: await countAudience(audience, key) };
}

/** Test send to one address (the admin's own), not recorded. */
export async function sendNewsletterTest(content: NewsletterContent, to: string, userId: string, site: string) {
  await sendBatch([newsletterEmail(content, to, site, unsubscribeUrl(site, userId, content.lang, 'news'))]);
}
