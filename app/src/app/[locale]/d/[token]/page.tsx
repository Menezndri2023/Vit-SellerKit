import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { docIntl, docMoneyIntl, docTranslator } from '@/lib/documents/doc-i18n';
import { formatMinor } from '@/lib/money';
import DocumentView from '@/components/documents/DocumentView';
import { connectDb } from '@/lib/db';
import { loadDocView } from '@/lib/documents/load';
import { findByShareToken } from '@/lib/documents/share';
import { isOpenInvoice, paypalPayee } from '@/lib/payments/online';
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
  // What the client came for, first: how much, by when, and how to pay
  const open = isOpenInvoice(doc) && payment !== 'success';
  const due = formatMinor(view.amountDue, view.currency, docMoneyIntl(view.lang, view.currency));
  const dueDate = view.dueDate ? new Intl.DateTimeFormat(docIntl(view.lang), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(view.dueDate)) : null;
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
        {open && (
          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="text-sm text-muted">
                {t('amountDue')}
                {view.number ? ` · ${view.number}` : ''}
              </p>
              <p className="tabular font-display text-4xl font-extrabold tracking-tight">{due}</p>
              {dueDate && (
                <p className="mt-1 text-sm text-muted">
                  {t('dueDate')}
                  {view.lang === 'fr' ? ' : ' : ': '}
                  {dueDate}
                </p>
              )}
            </div>
            {canPayOnline && (
              <form method="post" action={`/api/public/${token}/paypal`} className="flex flex-col gap-2 sm:max-w-xs sm:items-end">
                <input type="hidden" name="locale" value={locale} />
                <button type="submit" className="h-12 rounded-xl bg-[#FFC439] px-6 font-semibold text-[#111827] hover:brightness-95">
                  {t('payPaypal')}
                </button>
                <p className="text-xs text-muted sm:text-end">{t('paySecure', { seller: sellerName })}</p>
              </form>
            )}
          </section>
        )}
        <DocumentView doc={view} />
        <p className="text-center text-xs text-muted">{t('madeWith')}</p>
      </div>
    </div>
  );
}
