import { routing } from '@/i18n/routing';
import { connectDb } from '@/lib/db';
import { findByShareToken } from '@/lib/documents/share';
import { recordOnlinePayment } from '@/lib/payments/online';
import { capturePaypalOrder } from '@/lib/payments/paypal';
import { siteUrl } from '@/lib/site-url';

/**
 * PayPal sends the payer back here after approval (?token=<order id>). Margokit captures the order
 * itself: a completed capture is the proof of payment and the invoice is updated at once.
 */
export async function GET(req: Request, ctx: RouteContext<'/api/public/[token]/paypal/return'>) {
  const { token } = await ctx.params;
  const url = new URL(req.url);
  const raw = url.searchParams.get('locale') ?? 'en';
  const locale = (routing.locales as readonly string[]).includes(raw) ? raw : 'en';
  const back = async (status: string) => Response.redirect(`${await siteUrl()}/${locale}/d/${token}?payment=${status}`, 303);

  await connectDb();
  const doc = await findByShareToken(token);
  if (!doc) return new Response('Not found', { status: 404 });
  const orderId = url.searchParams.get('token') ?? '';
  const capture = await capturePaypalOrder(orderId).catch((e) => {
    console.error('[paypal] capture:', (e as Error).message);
    return null;
  });
  if (!capture) return back('failed');
  const result = await recordOnlinePayment('paypal', capture, String(doc._id));
  if (result === 'mismatch' || result === 'not_found') {
    // Money was captured but doesn't match this invoice: keep a trace for support
    console.error('[paypal] capture does not match the document', { captureId: capture.captureId, doc: String(doc._id), result });
    return back('failed');
  }
  return back(result === 'pending' ? 'pending' : 'success');
}
