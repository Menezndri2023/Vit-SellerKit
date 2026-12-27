'use server';

import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { generateCode } from '@/lib/billing/codes';
import { endTrial } from '@/lib/billing/trial';
import { hmac } from '@/lib/crypto';
import { hasPlaceholder, type NewsletterContent } from '@/lib/email';
import { sendNewsletter, sendNewsletterTest } from '@/lib/newsletter';
import { siteUrl } from '@/lib/site-url';
import { connectDb, mongoClient } from '@/lib/db';
import { actionAdmin } from '@/lib/session';
import { ActivationCode } from '@/models/ActivationCode';
import { audit } from '@/models/AuditLog';
import { Review } from '@/models/Review';
import { Subscription } from '@/models/Subscription';

/** Every admin page is read again, including the ones reached with the Back button. */
const refreshAdmin = () => revalidatePath('/[locale]/admin', 'layout');

const DAY = 86_400_000;

async function userExists(userId: string) {
  if (!ObjectId.isValid(userId)) return false;
  return Boolean(await mongoClient().db().collection('user').findOne({ _id: new ObjectId(userId) }, { projection: { _id: 1 } }));
}

/** Grants or extends manual Pro access (e.g. a WhatsApp sale paid by transfer). */
export async function grantPro(userId: string, days: number | null) {
  const admin = await actionAdmin();
  if (days !== null && ![30, 365].includes(days)) return;
  await connectDb();
  if (!(await userExists(userId))) return;
  const now = new Date();
  const current = await Subscription.findOne({ userId, provider: 'manual', status: { $in: ['active', 'cancelled'] } }).sort({ expiresAt: -1 });
  if (current && !current.expiresAt) return; // already lifetime
  const from = current?.expiresAt && current.expiresAt > now ? current.expiresAt : now;
  const expiresAt = days === null ? null : new Date(from.getTime() + days * DAY);
  if (current) {
    current.expiresAt = expiresAt;
    current.status = 'active';
    current.remindersSent = [];
    await current.save();
  } else {
    await Subscription.create({ userId, plan: 'manual', provider: 'manual', status: 'active', expiresAt });
  }
  await endTrial(userId, now);
  await audit({ userId, actorId: admin.id, action: 'admin.grant', targetType: 'user', targetId: userId, details: { days } });
  refreshAdmin();
}

export async function revokePro(userId: string) {
  const admin = await actionAdmin();
  await connectDb();
  await Subscription.updateMany({ userId, status: { $in: ['active', 'cancelled'] } }, { $set: { status: 'revoked' } });
  await audit({ userId, actorId: admin.id, action: 'admin.revoke', targetType: 'user', targetId: userId });
  refreshAdmin();
}

const codesSchema = z.object({
  count: z.coerce.number().int().min(1).max(100),
  duration: z.enum(['30', '365', 'lifetime']),
  note: z.string().trim().max(200).optional(),
});

export type CodesState = { codes?: string[]; error?: string };

export async function createCodes(_prev: CodesState, form: FormData): Promise<CodesState> {
  const admin = await actionAdmin();
  const parsed = codesSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: 'invalid' };
  await connectDb();
  const batch = `admin-${new Date().toISOString().slice(0, 16)}`;
  const durationDays = parsed.data.duration === 'lifetime' ? null : Number(parsed.data.duration);
  const codes = Array.from({ length: parsed.data.count }, generateCode);
  await ActivationCode.insertMany(codes.map((c) => ({ codeHash: hmac(c), hint: c.slice(-4), batch, durationDays, note: parsed.data.note || undefined, createdBy: admin.id })));
  await audit({ userId: admin.id, actorId: admin.id, action: 'admin.codes.create', targetType: 'batch', targetId: batch, details: { count: codes.length, durationDays } });
  refreshAdmin();
  // Shown once: only hashes are stored
  return { codes };
}

export async function revokeCode(id: string) {
  const admin = await actionAdmin();
  if (!ObjectId.isValid(id)) return;
  await connectDb();
  await ActivationCode.updateOne({ _id: id, usedBy: { $exists: false } }, { $set: { revokedAt: new Date() } });
  await audit({ userId: admin.id, actorId: admin.id, action: 'admin.codes.revoke', targetType: 'code', targetId: id });
  refreshAdmin();
}

/** Review moderation: only approved reviews are ever shown publicly. */
export async function moderateReview(id: string, decision: 'approve' | 'reject' | 'delete') {
  const admin = await actionAdmin();
  if (!ObjectId.isValid(id) || !['approve', 'reject', 'delete'].includes(decision)) return;
  await connectDb();
  if (decision === 'delete') await Review.deleteOne({ _id: id });
  else
    await Review.updateOne(
      { _id: id, status: { $in: ['pending', 'approved', 'rejected'] } },
      { $set: { status: decision === 'approve' ? 'approved' : 'rejected', approvedAt: decision === 'approve' ? new Date() : null, moderatedBy: admin.id } },
    );
  await audit({ userId: admin.id, actorId: admin.id, action: `admin.review.${decision}`, targetType: 'review', targetId: id });
  refreshAdmin();
}

// ── Newsletter ───────────────────────────────────────────────────────────────

const newsletterSchema = z.object({
  key: z.string().trim().regex(/^[A-Za-z0-9-]{2,60}$/),
  lang: z.enum(['fr', 'en', 'ar']),
  audience: z.enum(['fr', 'en', 'ar', 'all']),
  subject: z.string().trim().min(3).max(150),
  preview: z.string().trim().max(200),
  body: z.string().trim().min(20).max(10_000),
  buttonLabel: z.string().trim().min(2).max(60),
  buttonUrl: z.url({ protocol: /^https?$/ }),
  signature: z.string().trim().max(500),
  mode: z.enum(['test', 'send']),
  confirm: z.string().optional(),
});

export type NewsletterState = { ok?: 'test' | 'send'; sent?: number; left?: number; error?: 'invalid' | 'placeholder' | 'confirm' | 'send'; detail?: string };

/** Test to the admin's own address, or the real send (typed confirmation, resumable, never twice to the same person). */
export async function sendNewsletterAction(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  const admin = await actionAdmin();
  const parsed = newsletterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: 'invalid', detail: parsed.error.issues.map((i) => i.path.join('.')).join(', ') };
  const d = parsed.data;
  if ([d.subject, d.preview, d.body, d.buttonLabel, d.signature].some(hasPlaceholder)) return { error: 'placeholder' };
  const content: NewsletterContent = { lang: d.lang, subject: d.subject, preview: d.preview, body: d.body, button: { label: d.buttonLabel, url: d.buttonUrl }, signature: d.signature };
  const site = await siteUrl();
  await connectDb();
  try {
    if (d.mode === 'test') {
      await sendNewsletterTest(content, admin.email, admin.id, site);
      return { ok: 'test' };
    }
    if (d.confirm?.trim().toUpperCase() !== 'ENVOYER') return { error: 'confirm' };
    const { sent, left } = await sendNewsletter(content, d.key, d.audience, site, 1000);
    await audit({ userId: admin.id, actorId: admin.id, action: 'admin.newsletter', targetType: 'newsletter', targetId: d.key, details: { audience: d.audience, sent, left } });
    refreshAdmin();
    return { ok: 'send', sent, left };
  } catch (e) {
    return { error: 'send', detail: (e as Error).message.slice(0, 300) };
  }
}
