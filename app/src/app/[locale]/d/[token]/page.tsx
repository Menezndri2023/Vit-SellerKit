import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { docTranslator } from '@/lib/documents/doc-i18n';
import DocumentView from '@/components/documents/DocumentView';
import { connectDb } from '@/lib/db';
import { loadDocView } from '@/lib/documents/load';
import { findByShareToken } from '@/lib/documents/share';
import { paypalPayee } from '@/lib/payments/online';
import { clientIp, rateLimit } from '@/lib/rate-limit';

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer', alternates: null };

/** What the user's client sees: the document, a PDF download and the payment options. No account needed. */
export default async function PublicDocumentPage({ params, searchParams }: PageProps<'/[locale]/d/[token]'>) {
  const { locale, token } = await params;
  const { payment } = await searchParams;
  setRequestLocale(locale);
  if (!(await rateLimit('public-doc', await clientIp(), 60, 60))) notFound();
  await connectDb();
  const doc = await findByShareToken(token);
  if (!doc) notFound();
  const view = await loadDocView(doc);
  const t = docTranslator(view.lang, 'doc');
  // Not again while a payment just sent is still held by PayPal
  const canPayOnline = payment !== 'pending' && Boolean(await paypalPayee(doc));
  const sellerName = view.seller?.tradeName || view.seller?.legalName || '';
  const notice = { success: 'paymentSuccess', failed: 'paymentFailed', cancelled: 'paymentCancelled', unavailable: 'paymentUnavailable', pending: 'paymentPending' }[String(payment)] as
    | 'paymentSuccess'
    | 'paymentPending'
    | 'paymentFailed'
    | 'paymentCancelled'
    | 'paymentUnavailable'
    | undefined;

  return (
    <div className="min-h-dvh bg-bg px-4 py-6 sm:py-10">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-lg font-bold">{view.seller?.tradeName || view.seller?.legalName}</p>
          <a href={`/api/public/${token}/pdf`} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 font-semibold text-bg hover:opacity-90">
            {t('download')}
          </a>
        </div>
        {notice && (
          <p role="status" className={`rounded-xl px-4 py-3 text-sm font-medium ${notice === 'paymentSuccess' ? 'bg-profit/10 text-profit' : 'bg-surface text-ink ring-1 ring-line'}`}>
            {t(notice)}
          </p>
        )}
        {canPayOnline && (
          <form method="post" action={`/api/public/${token}/paypal`} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <input type="hidden" name="locale" value={locale} />
            <div>
              <p className="font-display text-lg font-bold">{t('payOnline')}</p>
              <p className="text-sm text-muted">{t('paySecure', { seller: sellerName })}</p>
            </div>
            <button type="submit" className="h-12 shrink-0 rounded-xl bg-[#FFC439] px-6 font-semibold text-[#111827] hover:brightness-95">
              {t('payPaypal')}
            </button>
          </form>
        )}
        <DocumentView doc={view} />
        <p className="text-center text-xs text-muted">{t('madeWith')}</p>
      </div>
    </div>
  );
}
