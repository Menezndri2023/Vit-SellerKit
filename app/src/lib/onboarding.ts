import 'server-only';
import { ObjectId } from 'mongodb';
import { hmac, safeEqual } from './crypto';
import { mongoClient } from './db';
import { messageFor } from './admin/stages';
import { onboardingEmail, personalEmail, sendEmail, type OnboardingKind } from './email';
import { AuditLog, audit } from '@/models/AuditLog';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Document } from '@/models/Document';
import { settingOn } from '@/models/Setting';
import { Subscription } from '@/models/Subscription';

const DAY = 86_400_000;

/** The series: day after sign-up, and the condition for sending (nothing is sent twice). */
export type AutoKind = OnboardingKind | 'help' | 'last' | 'feedback';
export const ONBOARDING: { kind: AutoKind; day: number; when: (f: { issued: boolean; pro: boolean }) => boolean }[] = [
  { kind: 'first', day: 1, when: (f) => !f.issued },
  // Still no invoice: a personal message about the step where they stopped. Otherwise: how to get paid
  { kind: 'help', day: 4, when: (f) => !f.issued },
  { kind: 'share', day: 4, when: (f) => f.issued },
  { kind: 'pro', day: 8, when: (f) => f.issued && !f.pro },
  { kind: 'last', day: 14, when: (f) => !f.issued },
  { kind: 'feedback', day: 14, when: (f) => f.issued },
];
/** The owner wrote personally less than this many days ago: automatic messages wait. */
const PERSONAL_PAUSE_DAYS = 5;
/** An email is only sent within this many days after its due day (no retroactive series for old accounts). */
const GRACE_DAYS = 3;

type UserRow = { _id: unknown; name?: string; email?: string; emailVerified?: boolean; createdAt?: Date; uiLocale?: string; emailOptOut?: boolean; onboardingSent?: string[] };

/** Which email (if any) a user should get now. Pure: unit-tested. */
export function dueOnboarding(user: UserRow, facts: { issued: boolean; pro: boolean }, now = new Date()): AutoKind | null {
  if (!user.email || !user.emailVerified || user.emailOptOut || !user.createdAt) return null;
  const age = (now.getTime() - new Date(user.createdAt).getTime()) / DAY;
  for (const step of ONBOARDING) {
    if (user.onboardingSent?.includes(step.kind)) continue;
    if (age >= step.day && age < step.day + GRACE_DAYS && step.when(facts)) return step.kind;
  }
  return null;
}

export const unsubscribeToken = (userId: string) => hmac(`unsubscribe:${userId}`).slice(0, 32);
export const isValidUnsubscribe = (userId: string, token: string) => ObjectId.isValid(userId) && safeEqual(token, unsubscribeToken(userId));
/** `k=news` unsubscribes from the newsletter; without it, from the getting-started tips. */
export const unsubscribeUrl = (site: string, userId: string, lang: string, kind?: 'news') =>
  `${site}/api/email/unsubscribe?u=${userId}&t=${unsubscribeToken(userId)}&l=${lang}${kind ? `&k=${kind}` : ''}`;

const LAST = {
  fr: { subject: 'Qu’est-ce qui t’a arrêté ?', body: 'Bonjour {name},\n\nTu as ouvert un compte Margokit il y a deux semaines, sans faire de facture. C’est utile pour moi de comprendre : il manquait quelque chose, c’était trop long, ou tu n’en avais pas besoin ?\n\nUne phrase suffit, je lis tout. Et c’est mon dernier message à ce sujet.' },
  en: { subject: 'What stopped you?', body: 'Hello {name},\n\nYou opened a Margokit account two weeks ago and have not made an invoice yet. It helps me to understand why: was something missing, did it take too long, or did you not need it?\n\nOne sentence is enough, I read everything. And this is my last message about it.' },
  ar: { subject: 'ما الذي أوقفك؟', body: 'مرحباً {name}،\n\nفتحت حساباً على Margokit قبل أسبوعين ولم تنشئ فاتورة بعد. يهمني أن أفهم السبب: هل نقصك شيء، أم استغرق الأمر وقتاً طويلاً، أم لم تكن بحاجة إليه؟\n\nجملة واحدة تكفي، فأنا أقرأ كل الرسائل. وهذه آخر رسالة مني حول هذا الموضوع.' },
};

async function autoEmail(kind: AutoKind, u: { id: string; name: string; email: string; lang: 'fr' | 'en' | 'ar' }, site: string, stop: string) {
  if (kind === 'first' || kind === 'share' || kind === 'pro') return onboardingEmail(kind, u.lang, u.email, site, stop);
  const ready = kind === 'help' && ((await BusinessProfile.exists({ userId: u.id })) || (await Document.exists({ userId: u.id })));
  const m = kind === 'last' ? { subject: LAST[u.lang].subject, body: LAST[u.lang].body.replace('{name}', u.name.trim().split(/\s+/)[0]) } : messageFor(kind === 'feedback' ? 'invoicing' : ready ? 'ready' : 'empty', u.lang, u.name, site)!;
  return personalEmail({ to: u.email, lang: u.lang, ...m, replyTo: process.env.CONTACT_EMAIL?.trim() || 'hello@margokit.com', unsubscribe: stop });
}

/** Daily cron: sends at most one onboarding email per user per day. */
export async function runOnboarding(site: string, now = new Date(), limit = 200): Promise<number> {
  if (!(await settingOn('userEmails', true))) return 0;
  const users = mongoClient().db().collection<UserRow>('user');
  const lastDay = Math.max(...ONBOARDING.map((s) => s.day)) + GRACE_DAYS;
  const candidates = await users
    .find({ emailVerified: true, emailOptOut: { $ne: true }, createdAt: { $gte: new Date(now.getTime() - lastDay * DAY), $lte: new Date(now.getTime() - DAY) } })
    .project<UserRow>({ name: 1, email: 1, emailVerified: 1, createdAt: 1, uiLocale: 1, emailOptOut: 1, onboardingSent: 1 })
    .limit(limit)
    .toArray();
  let sent = 0;
  for (const u of candidates) {
    const id = String(u._id);
    const [issued, pro] = await Promise.all([
      Document.exists({ userId: id, issuedAt: { $exists: true } }).then(Boolean),
      Subscription.exists({ userId: id, status: { $in: ['active', 'cancelled'] }, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }).then(Boolean),
    ]);
    const kind = dueOnboarding(u, { issued, pro }, now);
    if (!kind) continue;
    if (await AuditLog.exists({ userId: id, action: 'admin.email', at: { $gte: new Date(now.getTime() - PERSONAL_PAUSE_DAYS * DAY) } })) continue;
    const lang = u.uiLocale === 'fr' || u.uiLocale === 'ar' ? u.uiLocale : 'en';
    try {
      const stop = unsubscribeUrl(site, id, lang);
      const email = await autoEmail(kind, { id, name: u.name ?? '', email: u.email!, lang }, site, stop);
      await sendEmail(email);
      await users.updateOne({ _id: u._id } as never, { $addToSet: { onboardingSent: kind } });
      await audit({ userId: id, actorId: 'system', action: 'auto.email', targetType: 'user', targetId: id, details: { subject: email.subject } });
      sent++;
    } catch (e) {
      console.error(`[onboarding] ${kind} not sent:`, (e as Error).message);
    }
  }
  return sent;
}

export async function optOut(userId: string): Promise<void> {
  await mongoClient()
    .db()
    .collection('user')
    .updateOne({ _id: new ObjectId(userId) } as never, { $set: { emailOptOut: true, emailOptOutAt: new Date() } });
}
