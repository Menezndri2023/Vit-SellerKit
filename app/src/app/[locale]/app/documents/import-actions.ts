'use server';

import { redirect } from '@/i18n/navigation';
import { countryRules, normalizeIdFor, validateId } from '@/lib/countries';
import { connectDb } from '@/lib/db';
import { draftSchema } from '@/lib/documents/draft-schema';
import { defaultNumbering } from '@/lib/documents/numbering';
import { derive } from '@/lib/documents/service';
import { savedFreeInvoice } from '@/lib/documents/free-invoice-import';
import { actionUser } from '@/lib/session';
import { clientSchema, profileSchema } from '@/lib/validation';
import { audit } from '@/models/AuditLog';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Client } from '@/models/Client';
import { Document } from '@/models/Document';

const day = (iso: string | undefined) => (iso ? new Date(`${iso}T00:00:00Z`) : undefined);

/**
 * Brings an invoice written in the free generator (kept in the visitor's browser) into the account:
 * business profile (only if there is none yet), client, and a draft to check. The browser's data is
 * never trusted: it goes through the same schemas as the forms. Numbers are given by Margokit on issue.
 */
export async function importFreeInvoice(raw: unknown, locale: string): Promise<{ error: true }> {
  const user = await actionUser();
  const saved = savedFreeInvoice.safeParse(raw);
  if (!saved.success) return { error: true };
  const s = saved.data;
  await connectDb();

  // An identifier with a typo must not block the import: it is left out and asked again before issuing
  const ids = (p: { country: string; ids: Record<string, string> }) => Object.fromEntries(Object.entries(p.ids).filter(([scheme, v]) => v.trim() && validateId(p.country, scheme, normalizeIdFor(scheme, v))));
  const address = (p: typeof s.seller | typeof s.buyer) => ({ line1: p.line1, postalCode: p.postalCode, city: p.city, country: p.country });

  if (!(await BusinessProfile.exists({ userId: user.id }))) {
    const profile = profileSchema.safeParse({
      legalName: s.seller.name,
      address: address(s.seller),
      email: s.seller.email || user.email,
      phone: s.seller.phone,
      ids: ids(s.seller),
      vatRegime: s.seller.vatRegime,
      taxRates: countryRules(s.seller.country).taxRates.map((rate) => ({ name: '', rate: String(rate) })),
      paymentTermsDays: 30,
      defaultCurrency: s.currency,
      defaultDocLocale: s.lang,
      numbering: defaultNumbering(s.lang),
    });
    if (!profile.success) return { error: true };
    await BusinessProfile.updateOne({ userId: user.id }, { $setOnInsert: { ...profile.data, userId: user.id } }, { upsert: true, runValidators: true });
  }

  const client = clientSchema.safeParse({ kind: s.buyer.kind, name: s.buyer.name, email: s.buyer.email, address: address(s.buyer), ids: ids(s.buyer) });
  if (!client.success) return { error: true };

  const charges = s.seller.vatRegime === 'standard';
  const draft = draftSchema.safeParse({
    type: s.type,
    issueDate: s.issueDate,
    dueDate: s.type === 'invoice' ? s.dueDate : '',
    validUntil: s.type === 'quote' ? s.dueDate : '',
    currency: s.currency,
    docLocale: s.lang,
    notes: s.notes,
    lines: s.lines.map((l) => {
      const rate = charges ? Number(l.taxRate.replace(',', '.')) || 0 : 0;
      return { description: l.description, kind: s.operation === 'goods' ? 'goods' : 'service', qty: l.qty, unitPrice: l.unitPrice, vatCategory: !charges ? 'O' : rate > 0 ? 'S' : 'Z', taxRate: rate };
    }),
  });
  if (!draft.success) return { error: true };
  const d = draft.data;

  const known = await Client.findOne({ userId: user.id, name: client.data.name }).select('_id').lean();
  const clientId = String(known?._id ?? (await Client.create({ ...client.data, userId: user.id }))._id);
  const derived = derive({ lines: d.lines, payments: [], type: d.type, status: 'draft' });
  const created = await Document.create({
    userId: user.id,
    status: 'draft',
    type: d.type,
    clientId,
    issueDate: day(d.issueDate)!,
    dueDate: day(d.dueDate),
    validUntil: day(d.validUntil),
    currency: d.currency,
    docLocale: d.docLocale,
    notes: d.notes || undefined,
    lines: d.lines.map((l, i) => ({ ...l, net: derived.lineNets[i] })),
    totals: derived.totals,
    operationCategory: derived.operationCategory,
    amountDue: derived.amountDue,
  });
  await audit({ userId: user.id, actorId: user.id, action: 'document.create', targetType: 'document', targetId: String(created._id), details: { type: d.type, from: 'generator' } });
  redirect({ href: `/app/documents/${created._id}`, locale });
  return { error: true };
}
