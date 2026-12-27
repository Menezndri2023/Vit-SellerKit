'use server';

import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { redirect } from '@/i18n/navigation';
import { CHANNELS, PROSPECT_KINDS, PROSPECT_STAGES, PROSPECT_TARGETS, IMPORT_ERROR, STAGE_LABEL, nextFollowUp, parseProspects } from '@/lib/admin/prospects';
import { suppressed } from '@/lib/admin/outreach';
import { getAuth } from '@/lib/auth';
import { connectDb, mongoClient } from '@/lib/db';
import { personalEmail, sendEmail } from '@/lib/email';
import { unsubscribeUrl } from '@/lib/onboarding';
import { actionAdmin } from '@/lib/session';
import { siteUrl } from '@/lib/site-url';
import { AdminTask } from '@/models/AdminTask';
import { audit } from '@/models/AuditLog';
import { Prospect } from '@/models/Prospect';

/** Every admin page is read again, including the ones reached with the Back button. */
const refreshAdmin = () => revalidatePath('/[locale]/admin', 'layout');

export type AdminState = { ok?: string; error?: string };
const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).optional().transform((v) => v || undefined);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')).optional().transform((v) => (v ? new Date(`${v}T00:00:00Z`) : undefined));

async function findUser(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return mongoClient().db().collection('user').findOne({ _id: new ObjectId(id) }, { projection: { email: 1, name: 1, uiLocale: 1, emailVerified: 1, emailOptOut: 1 } });
}

// ── Users ────────────────────────────────────────────────────────────────────

/** Personal message to one user, read and sent by the admin. Refused to people who opted out of our emails. */
export async function emailUser(userId: string, _prev: AdminState, form: FormData): Promise<AdminState> {
  const admin = await actionAdmin();
  const d = z.object({ subject: text(150).min(3), body: text(5000).min(10) }).safeParse(Object.fromEntries(form));
  if (!d.success) return { error: 'Écris un objet et un message.' };
  await connectDb();
  const u = await findUser(userId);
  if (!u?.email) return { error: 'Compte introuvable.' };
  if (u.emailOptOut) return { error: 'Cette personne a refusé nos e-mails.' };
  const lang = u.uiLocale === 'fr' || u.uiLocale === 'ar' ? (u.uiLocale as 'fr' | 'ar') : 'en';
  try {
    await sendEmail(personalEmail({ to: u.email as string, lang, subject: d.data.subject, body: d.data.body, replyTo: admin.email, unsubscribe: unsubscribeUrl(await siteUrl(), userId, lang) }));
  } catch {
    return { error: 'L’envoi a échoué. Réessaie dans quelques minutes.' };
  }
  await audit({ userId, actorId: admin.id, action: 'admin.email', targetType: 'user', targetId: userId, details: { subject: d.data.subject, body: d.data.body } });
  refreshAdmin();
  return { ok: 'Message envoyé.' };
}

export async function resendVerification(userId: string): Promise<AdminState> {
  const admin = await actionAdmin();
  await connectDb();
  const u = await findUser(userId);
  if (!u?.email || u.emailVerified) return { error: 'Cet e-mail est déjà confirmé.' };
  const lang = u.uiLocale === 'fr' || u.uiLocale === 'ar' ? u.uiLocale : 'en';
  try {
    await getAuth().api.sendVerificationEmail({ body: { email: u.email as string, callbackURL: `/${lang}/app` } });
  } catch {
    return { error: 'L’envoi a échoué. Réessaie dans quelques minutes.' };
  }
  await audit({ userId, actorId: admin.id, action: 'admin.verification', targetType: 'user', targetId: userId });
  refreshAdmin();
  return { ok: 'E-mail de confirmation renvoyé.' };
}

/** A note (no date) or a dated reminder; about a user, or general. */
export async function addTask(userId: string | null, _prev: AdminState, form: FormData): Promise<AdminState> {
  const admin = await actionAdmin();
  const d = z.object({ text: text(1000).min(2), dueAt: day }).safeParse(Object.fromEntries(form));
  if (!d.success) return { error: 'Écris quelques mots.' };
  await connectDb();
  if (userId && !(await findUser(userId))) return { error: 'Compte introuvable.' };
  const task = !userId || d.data.dueAt;
  await AdminTask.create({ kind: task ? 'task' : 'note', text: d.data.text, dueAt: d.data.dueAt, userId: userId ?? undefined, createdBy: admin.id });
  refreshAdmin();
  return { ok: 'Ajouté.' };
}

export async function completeTask(id: string): Promise<void> {
  await actionAdmin();
  if (!ObjectId.isValid(id)) return;
  await connectDb();
  await AdminTask.updateOne({ _id: id }, { $set: { doneAt: new Date() } });
  refreshAdmin();
}

export async function deleteTask(id: string): Promise<void> {
  await actionAdmin();
  if (!ObjectId.isValid(id)) return;
  await connectDb();
  await AdminTask.deleteOne({ _id: id });
  refreshAdmin();
}

// ── Prospects ────────────────────────────────────────────────────────────────

const prospectSchema = z.object({
  name: text(150).min(1),
  kind: z.enum(PROSPECT_KINDS),
  target: z.enum(PROSPECT_TARGETS),
  channel: z.enum(CHANNELS),
  contact: optional(254),
  url: optional(500).refine((v) => !v || /^https?:\/\/[^\s]+$/.test(v)),
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).or(z.literal('')).optional().transform((v) => v || undefined),
  city: optional(100),
  message: optional(3000),
  nextAt: day,
});

export async function saveProspect(id: string | null, _prev: AdminState, form: FormData): Promise<AdminState> {
  await actionAdmin();
  const d = prospectSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: `Champ à corriger : ${d.error.issues.map((i) => ({ name: 'nom', url: 'lien (https://…)', country: 'pays (2 lettres, ex. MA)' })[String(i.path[0])] ?? i.path[0]).join(', ')}.` };
  await connectDb();
  if (id) {
    if (!ObjectId.isValid(id)) return { error: 'Prospect introuvable.' };
    const unset = Object.fromEntries(Object.entries(d.data).filter(([, v]) => v === undefined).map(([k]) => [k, 1]));
    await Prospect.updateOne({ _id: id }, { $set: d.data, ...(Object.keys(unset).length ? { $unset: unset } : {}) }, { runValidators: true });
    refreshAdmin();
    return { ok: 'Enregistré.' };
  }
  const created = await Prospect.create({ ...d.data, nextAt: d.data.nextAt ?? new Date() });
  redirect({ href: `/admin/prospects/${created._id}`, locale: String(form.get('locale') ?? 'fr') });
  return {};
}

/** Moves a prospect and plans the next follow-up (4 days after a first message, for instance). */
export async function moveProspect(id: string, stage: string): Promise<void> {
  await actionAdmin();
  const s = PROSPECT_STAGES.find((x) => x === stage);
  if (!s || !ObjectId.isValid(id)) return;
  await connectDb();
  const now = new Date();
  const next = nextFollowUp(s, now);
  await Prospect.updateOne(
    { _id: id },
    { $set: { stage: s, ...(s === 'contacted' ? { contactedAt: now } : {}), ...(next ? { nextAt: next } : {}) }, ...(next ? {} : { $unset: { nextAt: 1 } }), $push: { history: { at: now, text: `Étape : ${STAGE_LABEL[s]}` } } },
  );
  refreshAdmin();
}

export async function noteProspect(id: string, _prev: AdminState, form: FormData): Promise<AdminState> {
  await actionAdmin();
  const note = String(form.get('text') ?? '').trim().slice(0, 1000);
  if (!note || !ObjectId.isValid(id)) return { error: 'Écris quelques mots.' };
  await connectDb();
  await Prospect.updateOne({ _id: id }, { $push: { history: { at: new Date(), text: note } } });
  refreshAdmin();
  return { ok: 'Ajouté.' };
}

export async function deleteProspect(id: string, locale: string): Promise<void> {
  const admin = await actionAdmin();
  if (!ObjectId.isValid(id)) return;
  await connectDb();
  await Prospect.deleteOne({ _id: id });
  await audit({ userId: admin.id, actorId: admin.id, action: 'admin.prospect.delete', targetType: 'prospect', targetId: id });
  redirect({ href: '/admin/prospects', locale });
}

/** Pasted table. Someone already in the list (same name, or same contact) is left as it is. */
export async function importProspects(_prev: AdminState, form: FormData): Promise<AdminState> {
  const admin = await actionAdmin();
  const { rows, error } = parseProspects(String(form.get('table') ?? '').slice(0, 500_000));
  if (error) return { error: IMPORT_ERROR[error] };
  if (rows.length > 500) return { error: '500 lignes maximum par import.' };
  await connectDb();
  const existing = await Prospect.find().select('name contact').lean();
  // Someone who asked not to be contacted never comes back through a file
  const refused = await suppressed(rows.map((r) => r.contact ?? '').filter(Boolean));
  const seen = new Set(existing.flatMap((p) => [p.name.toLowerCase(), p.contact?.toLowerCase()].filter(Boolean)));
  const fresh = rows.filter((r) => {
    const keys = [r.name.toLowerCase(), r.contact?.toLowerCase()].filter((k): k is string => Boolean(k));
    if (keys.some((k) => seen.has(k)) || (r.contact && refused.has(r.contact))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
  const now = new Date();
  if (fresh.length) await Prospect.insertMany(fresh.map((r) => ({ ...r, nextAt: now })));
  await audit({ userId: admin.id, actorId: admin.id, action: 'admin.prospect.import', targetType: 'prospect', targetId: 'import', details: { added: fresh.length } });
  refreshAdmin();
  const known = rows.length - fresh.length;
  return { ok: `${fresh.length} prospect${fresh.length > 1 ? 's' : ''} ajouté${fresh.length > 1 ? 's' : ''}${known ? `, ${known} déjà dans ta liste ou à ne plus contacter` : ''}.` };
}
