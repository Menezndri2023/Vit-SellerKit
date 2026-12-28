'use server';

import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { OUTREACH_TEMPLATE } from '@/content/outreach';
import { redirect } from '@/i18n/navigation';
import { mailboxAddress, realMailbox } from '@/lib/admin/mailbox';
import { eligible, enroll, outreachMail } from '@/lib/admin/outreach';
import { unknownVariables } from '@/lib/admin/sequence';
import { connectDb } from '@/lib/db';
import { actionAdmin } from '@/lib/session';
import { siteUrl } from '@/lib/site-url';
import { audit } from '@/models/AuditLog';
import { Campaign } from '@/models/Campaign';
import { Prospect } from '@/models/Prospect';
import { Setting } from '@/models/Setting';
import type { AdminState } from './crm-actions';

const refreshAdmin = () => revalidatePath('/[locale]/admin', 'layout');
const trace = (adminId: string, id: string, details: Record<string, unknown>) => audit({ userId: adminId, actorId: adminId, action: 'admin.campaign', targetType: 'campaign', targetId: id, details });

/** First Tuesday at least five days ahead: time to read the messages again before anything goes out. */
function defaultStart(now = new Date()): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 5));
  while (d.getUTCDay() !== 2) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

export async function createCampaign(locale: string): Promise<void> {
  const admin = await actionAdmin();
  await connectDb();
  const c = await Campaign.create({ ...OUTREACH_TEMPLATE, startAt: defaultStart() });
  await trace(admin.id, String(c._id), { created: c.name });
  redirect({ href: `/admin/campaigns/${c._id}`, locale });
}

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  startAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dailyLimit: z.coerce.number().int().min(1).max(20),
  steps: z.array(z.object({ day: z.coerce.number().int().min(0).max(60), subject: z.string().trim().min(3).max(150), body: z.string().trim().min(20).max(3000) })).min(1).max(4),
});

export async function saveCampaign(id: string, _prev: AdminState, form: FormData): Promise<AdminState> {
  const admin = await actionAdmin();
  const all = (k: string) => form.getAll(k).map(String);
  const days = all('day');
  const bodies = all('body');
  const d = schema.safeParse({ name: form.get('name'), startAt: form.get('startAt'), dailyLimit: form.get('dailyLimit'), steps: all('subject').map((subject, i) => ({ subject, day: days[i], body: bodies[i] })) });
  if (!d.success || !ObjectId.isValid(id)) return { error: 'Remplis chaque objet et chaque message.' };
  const wrong = d.data.steps.flatMap((s) => unknownVariables(s.subject + s.body));
  if (wrong.length) return { error: `Mot entre accolades inconnu : {${wrong[0]}}.` };
  await connectDb();
  const r = await Campaign.updateOne({ _id: id, status: { $ne: 'active' } }, { $set: { ...d.data, startAt: new Date(`${d.data.startAt}T00:00:00Z`) } });
  if (!r.matchedCount) return { error: 'Mets la campagne en pause pour la modifier.' };
  await trace(admin.id, id, { edited: true });
  refreshAdmin();
  return { ok: 'Enregistré.' };
}

/** Puts the suggested messages back in a campaign that is not running. Name, date and daily limit stay. */
export async function resetCampaignTexts(id: string): Promise<AdminState> {
  const admin = await actionAdmin();
  if (!ObjectId.isValid(id)) return { error: 'Campagne introuvable.' };
  await connectDb();
  const r = await Campaign.updateOne({ _id: id, status: { $ne: 'active' } }, { $set: { steps: OUTREACH_TEMPLATE.steps } });
  if (!r.matchedCount) return { error: 'Mets la campagne en pause pour la modifier.' };
  await trace(admin.id, id, { textsReset: true });
  refreshAdmin();
  return { ok: 'Textes proposés repris.' };
}

/** Starts (or resumes) the campaign: from here, messages leave by themselves on weekday mornings. */
export async function startCampaign(id: string): Promise<AdminState> {
  const admin = await actionAdmin();
  if (!ObjectId.isValid(id)) return { error: 'Campagne introuvable.' };
  if (!mailboxAddress()) return { error: 'Connecte d’abord la boîte d’envoi.' };
  await connectDb();
  const added = await enroll(id);
  if (!(await Prospect.exists({ campaignId: id }))) return { error: 'Aucun prospect ne peut recevoir cette campagne.' };
  await Campaign.updateOne({ _id: id }, { $set: { status: 'active' } });
  await trace(admin.id, id, { status: 'active', added });
  refreshAdmin();
  return { ok: 'Campagne lancée.' };
}

export async function pauseCampaign(id: string): Promise<AdminState> {
  const admin = await actionAdmin();
  if (!ObjectId.isValid(id)) return { error: 'Campagne introuvable.' };
  await connectDb();
  await Campaign.updateOne({ _id: id }, { $set: { status: 'paused' } });
  await trace(admin.id, id, { status: 'paused' });
  refreshAdmin();
  return { ok: 'Campagne en pause.' };
}

/** Sends the first message to the sending mailbox itself: checks the connection and the look. */
export async function testCampaign(id: string): Promise<AdminState> {
  await actionAdmin();
  const to = mailboxAddress();
  if (!to) return { error: 'Connecte d’abord la boîte d’envoi.' };
  if (!ObjectId.isValid(id)) return { error: 'Campagne introuvable.' };
  await connectDb();
  const c = await Campaign.findById(id).lean();
  const p = (await eligible())[0] ?? (await Prospect.findOne({ campaignId: id }).lean());
  if (!c?.steps?.[0]) return { error: 'Campagne introuvable.' };
  const site = await siteUrl();
  try {
    // Reading answers must work too: without it the campaign would never send
    await realMailbox().check([{ id: 'test', email: to, since: new Date() }]);
    // The stop link of a test leads nowhere: it must not remove a real prospect
    await realMailbox().send(outreachMail({ name: p?.name ?? 'Studio', city: p?.city, message: p?.message, contact: to }, c.steps[0], `${site}/api/outreach/stop?p=test&t=test`, site));
  } catch {
    return { error: 'La boîte d’envoi a refusé la connexion. Vérifie l’adresse et le mot de passe d’application.' };
  }
  return { ok: `Test envoyé à ${to}.` };
}

export async function setUserEmails(on: boolean): Promise<void> {
  const admin = await actionAdmin();
  await connectDb();
  await Setting.updateOne({ key: 'userEmails' }, { $set: { on } }, { upsert: true });
  await trace(admin.id, 'userEmails', { on });
  refreshAdmin();
}
