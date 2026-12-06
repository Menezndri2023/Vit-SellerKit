import { routing } from '@/i18n/routing';
import { connectDb } from '@/lib/db';
import { findByShareToken } from '@/lib/documents/share';
import { paypalPayee } from '@/lib/payments/online';
import { createPaypalOrder } from '@/lib/payments/paypal';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { siteUrl } from '@/lib/site-url';

const PAYPAL_LOCALES: Record<string, string> = { fr: 'fr-FR', en: 'en-US', ar: 'ar-EG', es: 'es-ES' };

/** "Pay with PayPal" on a shared invoice: creates the order (payee = the seller) and sends the payer to PayPal. */
export async function POST(req: Request, ctx: RouteContext<'/api/public/[token]/paypal'>) {
  const { token } = await ctx.params;
  const form = await req.formData().catch(() => null);
  const raw = String(form?.get('locale') ?? 'en');
  const locale = (routing.locales as readonly string[]).includes(raw) ? raw : 'en';
  const site = await siteUrl();
  const back = (status: string) => Response.redirect(`${site}/${locale}/d/${token}?payment=${status}`, 303);

  if (!(await rateLimit('paypal-order', await clientIp(), 10, 600))) return back('failed');
  await connectDb();
  const doc = await findByShareToken(token);
  if (!doc) return new Response('Not found', { status: 404 });
  const payee = await paypalPayee(doc);
  if (!payee) return back('unavailable');

  const order = await createPaypalOrder({
    documentId: String(doc._id),
    amountMinor: doc.amountDue ?? 0,
    currency: doc.currency,
    payeeEmail: payee,
    description: `${doc.number ?? ''} ${doc.seller?.tradeName || doc.seller?.legalName || ''}`.trim(),
    invoiceNumber: doc.number ?? undefined,
    brandName: doc.seller?.tradeName || doc.seller?.legalName || 'Margokit',
    locale: PAYPAL_LOCALES[doc.docLocale ?? locale] ?? 'en-US',
    returnUrl: `${site}/api/public/${token}/paypal/return?locale=${locale}`,
    cancelUrl: `${site}/${locale}/d/${token}?payment=cancelled`,
  }).catch((e) => {
    console.error('[paypal] order:', (e as Error).message);
    return null;
  });
  if (!order) return back('failed');
  return Response.redirect(order.approveUrl, 303);
}
