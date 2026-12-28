import 'server-only';
import { publisherLine } from '../brand';
import { hmac, safeEqual } from '../crypto';
import { Campaign } from '@/models/Campaign';
import { Prospect } from '@/models/Prospect';
import { Suppression } from '@/models/Suppression';
import type { Mailbox, OutgoingMail } from './mailbox';
import { blockedReason, dueStep, render, sendingDay } from './sequence';

const DAY = 86_400_000;
const emailHash = (email: string) => hmac(`suppress:${email.trim().toLowerCase()}`);

export const stopToken = (id: string) => hmac(`outreach:${id}`).slice(0, 32);
export const isValidStop = (id: string, token: string) => /^[0-9a-f]{24}$/.test(id) && safeEqual(token, stopToken(id));
export const stopUrl = (site: string, id: string) => `${site}/api/outreach/stop?p=${id}&t=${stopToken(id)}`;

/** "Don't contact me again": final, and remembered even if the prospect is deleted then imported again. */
export async function stopContact(id: string): Promise<void> {
  const p = await Prospect.findById(id).select('contact').lean();
  if (!p) return;
  if (p.contact) await Suppression.updateOne({ hash: emailHash(p.contact) }, { $setOnInsert: { hash: emailHash(p.contact), at: new Date() } }, { upsert: true });
  await Prospect.updateOne({ _id: id }, { $set: { optedOut: true, stage: 'lost' }, $unset: { nextAt: 1, campaignId: 1 }, $push: { history: { at: new Date(), text: 'A demandé à ne plus être contacté' } } });
}

/** Contacts (among these) who refused to be contacted. */
export async function suppressed(contacts: string[]): Promise<Set<string>> {
  const byHash = new Map(contacts.map((c) => [emailHash(c), c]));
  return new Set((await Suppression.find({ hash: { $in: [...byHash.keys()] } }).lean()).map((s) => byHash.get(s.hash)!));
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Plain message, with who writes, where the address comes from and how to refuse. */
export function outreachMail(p: { name: string; city?: string | null; message?: string | null; contact: string }, step: { subject?: string | null; body?: string | null }, stop: string, site: string): OutgoingMail {
  const body = render(step.body ?? '', p);
  const why = `${publisherLine('fr')}. Nous vous écrivons car cette adresse professionnelle est publiée sur votre site. Vos données et vos droits : ${site}/fr/legal/privacy`;
  const html = body
    .split(/\n{2,}/)
    .map((x) => `<p style="margin:0 0 14px">${escape(x).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}">${u}</a>`).replace(/\n/g, '<br>')}</p>`)
    .join('');
  return {
    to: p.contact,
    subject: render(step.subject ?? '', p),
    text: `${body}\n\n--\n${why}\nNe plus recevoir de message : ${stop}`,
    html: `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f172a">${html}<p style="margin:24px 0 0;font-size:12px;color:#64748b">${escape(why)}<br><a href="${escape(stop)}" style="color:#64748b">Ne plus recevoir de message</a></p></body></html>`,
    headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

/** Prospects who may receive a campaign and are in none yet. */
export async function eligible() {
  const free = await Prospect.find({ stage: 'new', channel: 'email', campaignId: { $exists: false }, optedOut: { $ne: true } }).lean();
  const refused = await suppressed(free.map((p) => p.contact ?? ''));
  return free.filter((p) => !blockedReason(p) && !refused.has(p.contact!));
}

export async function enroll(campaignId: string): Promise<number> {
  const ids = (await eligible()).map((p) => p._id);
  // No manual follow-up reminder: the campaign takes care of it
  if (ids.length) await Prospect.updateMany({ _id: { $in: ids } }, { $set: { campaignId, sent: 0 }, $unset: { nextAt: 1 } });
  return ids.length;
}

/** Kept 12 months after the last exchange, as the privacy policy says. Customers stay. */
export async function purgeProspects(now = new Date()): Promise<number> {
  return (await Prospect.deleteMany({ stage: { $ne: 'won' }, updatedAt: { $lt: new Date(now.getTime() - 365 * DAY) } })).deletedCount;
}

export type OutreachReport = { sent: number; replied: number; bounced: number; closed: number };

/**
 * One run a day. Answers are read first: if the mailbox can't be read, nothing is sent, so nobody who
 * answered gets an automatic follow-up. Each message is claimed before it is sent: never twice.
 */
export async function runOutreach(site: string, mailbox: Mailbox, now = new Date()): Promise<OutreachReport> {
  const report: OutreachReport = { sent: 0, replied: 0, bounced: 0, closed: 0 };
  const campaigns = await Campaign.find({ status: 'active' }).lean();
  if (!campaigns.length) return report;
  const ids = campaigns.map((c) => String(c._id));

  const waiting = await Prospect.find({ campaignId: { $in: ids }, stage: 'contacted', sent: { $gt: 0 } }).select('contact contactedAt').lean();
  const outcome = await mailbox.check(waiting.map((p) => ({ id: String(p._id), email: p.contact!, since: p.contactedAt ?? now })));
  for (const [id, what] of outcome) {
    const replied = what === 'replied';
    await Prospect.updateOne(
      { _id: id },
      { $set: replied ? { stage: 'replied', nextAt: now } : { stage: 'lost' }, $push: { history: { at: now, text: replied ? 'A répondu : lis sa réponse dans la boîte de prospection' : 'Adresse invalide : message non remis' } } },
    );
    report[replied ? 'replied' : 'bounced']++;
  }

  for (const c of campaigns) {
    if (!sendingDay(c.startAt, now)) continue;
    const steps = c.steps ?? [];
    const people = await Prospect.find({ campaignId: String(c._id), stage: { $in: ['new', 'contacted'] }, optedOut: { $ne: true } }).sort({ sent: -1, createdAt: 1 }).lean();
    const refused = await suppressed(people.map((p) => p.contact ?? ''));
    let left = c.dailyLimit ?? 8;
    // Already sent today (the job can be run again after a failure)
    left -= people.filter((p) => p.lastSentAt && now.getTime() - p.lastSentAt.getTime() < DAY / 2).length;
    for (const p of people) {
      const id = String(p._id);
      const sent = p.sent ?? 0;
      if (sent === 0 && p.stage !== 'new') continue; // written to by hand meanwhile
      if (refused.has(p.contact ?? '')) {
        await Prospect.updateOne({ _id: id }, { $set: { stage: 'lost', optedOut: true } });
        continue;
      }
      if (sent >= steps.length) {
        if (p.lastSentAt && now.getTime() - p.lastSentAt.getTime() > 10 * DAY) {
          await Prospect.updateOne({ _id: id }, { $set: { stage: 'lost' }, $push: { history: { at: now, text: 'Sans réponse : campagne terminée' } } });
          report.closed++;
        }
        continue;
      }
      const step = dueStep({ sent, lastSentAt: p.lastSentAt }, steps, now);
      // The address or the country may have been edited since it joined
      if (step === null || left <= 0 || blockedReason({ ...p, stage: 'new' })) continue;
      const mail = outreachMail({ name: p.name, city: p.city, message: p.message, contact: p.contact! }, steps[step], stopUrl(site, id), site);
      const claim = await Prospect.updateOne(
        { _id: id, stage: p.stage, optedOut: { $ne: true }, sent },
        { $set: { sent: sent + 1, lastSentAt: now, stage: 'contacted', ...(step === 0 ? { contactedAt: now } : {}) }, $push: { history: { at: now, text: `Message ${step + 1} envoyé : ${mail.subject}` } } },
      );
      if (!claim.modifiedCount) continue;
      try {
        await mailbox.send(mail);
        report.sent++;
        left--;
      } catch (e) {
        const rejected = [550, 551, 553].includes((e as { responseCode?: number }).responseCode ?? 0);
        await Prospect.updateOne(
          { _id: id },
          {
            $set: { stage: rejected ? 'lost' : p.stage, sent, ...(p.lastSentAt ? { lastSentAt: p.lastSentAt } : {}) },
            ...(p.lastSentAt ? {} : { $unset: { lastSentAt: 1, contactedAt: 1 } }),
            $push: { history: { at: now, text: rejected ? 'Adresse refusée par le serveur' : 'Envoi échoué : nouvel essai au prochain passage' } },
          },
        );
        if (!rejected) throw e; // mailbox problem: stop, and show it in Santé
        report.bounced++;
      }
    }
  }
  return report;
}
