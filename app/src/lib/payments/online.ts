import 'server-only';
import { ObjectId } from 'mongodb';
import { mongoClient } from '../db';
import { paymentReceivedEmail, sendEmail } from '../email';
import { reportCashed } from '../einvoice/transmit';
import { formatMinor } from '../money';
import { hasActivePro } from '../plan';
import { siteUrl } from '../site-url';
import { derive } from '../documents/service';
import { audit } from '@/models/AuditLog';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Document } from '@/models/Document';
import { PAYPAL_CURRENCIES, paypalConfigured, type Capture } from './paypal';

/**
 * Online payment of an invoice by the user's client, from the shared page. The provider layer
 * is PayPal today; Stripe will be a second provider behind the same "pay → capture → record" flow.
 */
export type OnlineProvider = 'paypal';

type PayableDoc = { userId: string; type: string; status: string; currency: string; amountDue?: number | null };

/** Open invoice with something left to pay. */
export const isOpenInvoice = (d: Pick<PayableDoc, 'type' | 'status' | 'amountDue'>) => (d.type === 'invoice' || d.type === 'deposit_invoice') && ['issued', 'sent'].includes(d.status) && (d.amountDue ?? 0) > 0;

/** The seller's PayPal account when the invoice can be paid online with it (Pro, supported currency, provider configured). */
export async function paypalPayee(doc: PayableDoc): Promise<string | null> {
  if (!paypalConfigured() || !isOpenInvoice(doc) || !PAYPAL_CURRENCIES.has(doc.currency)) return null;
  const profile = await BusinessProfile.findOne({ userId: doc.userId }).select('onlinePayments').lean();
  const email = profile?.onlinePayments?.paypalEmail;
  if (!email) return null;
  return (await hasActivePro(doc.userId)) ? email : null;
}

export type RecordResult = 'recorded' | 'duplicate' | 'mismatch' | 'not_found' | 'pending';

/**
 * Records a completed provider payment on the invoice (idempotent: the same capture is recorded
 * once, whether the payer reloads the return page or two requests race).
 */
export async function recordOnlinePayment(provider: OnlineProvider, capture: Capture, expectedDocId: string): Promise<RecordResult> {
  if (capture.documentId !== expectedDocId || !ObjectId.isValid(expectedDocId)) return 'mismatch';
  if (capture.status === 'pending') {
    // Money sent but held by PayPal: nothing is recorded until the seller accepts it in PayPal
    const doc = await Document.findById(expectedDocId).select('userId number buyer currency').lean();
    if (!doc) return 'not_found';
    await audit({ userId: doc.userId, actorId: 'system', action: 'payment.online.pending', targetType: 'document', targetId: expectedDocId, details: { provider, amount: capture.amountMinor, captureId: capture.captureId } });
    await notifySeller(doc.userId, expectedDocId, { number: doc.number ?? '', client: doc.buyer?.name ?? '', amount: capture.amountMinor, currency: doc.currency, fullyPaid: false, pending: true }).catch((e) =>
      console.error('[payments] seller email:', (e as Error).message),
    );
    return 'pending';
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const doc = await Document.findById(expectedDocId);
    if (!doc) return 'not_found';
    if (doc.currency !== capture.currency) return 'mismatch';
    if (doc.payments.some((p) => p.source === 'provider' && p.reference === capture.captureId)) return 'duplicate';
    doc.payments.push({ amount: capture.amountMinor, date: new Date(), method: provider, reference: capture.captureId, source: 'provider' });
    const d = derive({ lines: doc.lines, payments: doc.payments, type: doc.type, status: doc.status });
    doc.paid = d.paid;
    doc.amountDue = d.amountDue;
    doc.status = d.status as typeof doc.status;
    try {
      await doc.save();
    } catch (e) {
      // Changed meanwhile (optimistic concurrency): read again and retry
      if ((e as Error).name === 'VersionError') continue;
      throw e;
    }
    await audit({ userId: doc.userId, actorId: 'system', action: 'payment.online', targetType: 'document', targetId: expectedDocId, details: { provider, amount: capture.amountMinor, captureId: capture.captureId } });
    if (doc.status === 'paid') await reportCashed(doc.userId, expectedDocId).catch(() => undefined);
    await notifySeller(doc.userId, expectedDocId, { number: doc.number ?? '', client: doc.buyer?.name ?? '', amount: capture.amountMinor, currency: doc.currency, fullyPaid: doc.status === 'paid' }).catch((e) =>
      console.error('[payments] seller email:', (e as Error).message),
    );
    return 'recorded';
  }
  throw new Error('Could not record the payment after several attempts');
}

async function notifySeller(userId: string, docId: string, v: { number: string; client: string; amount: number; currency: string; fullyPaid: boolean; pending?: boolean }) {
  if (!ObjectId.isValid(userId)) return;
  const u = await mongoClient().db().collection('user').findOne({ _id: new ObjectId(userId) }, { projection: { email: 1, uiLocale: 1 } });
  if (!u?.email) return;
  const lang = u.uiLocale === 'fr' || u.uiLocale === 'ar' ? (u.uiLocale as string) : 'en';
  const amount = formatMinor(v.amount, v.currency, lang === 'ar' ? 'en' : lang);
  await sendEmail(paymentReceivedEmail(lang, u.email as string, { ...v, amount, url: `${await siteUrl()}/${lang}/app/documents/${docId}` }));
}
