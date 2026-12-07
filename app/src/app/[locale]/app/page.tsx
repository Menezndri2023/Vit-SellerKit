import { getTranslations, setRequestLocale } from 'next-intl/server';
import StatusBadge from '@/components/documents/StatusBadge';
import { NewsletterCard } from '@/components/newsletter/NewsletterChoice';
import ReferralCard from '@/components/referral/ReferralCard';
import { Link } from '@/i18n/navigation';
import { connectDb } from '@/lib/db';
import { todayIn } from '@/lib/documents/service';
import { displayStatus } from '@/lib/documents/status';
import { formatMinor } from '@/lib/money';
import { paypalConfigured } from '@/lib/payments/paypal';
import { newsletterOf } from '@/lib/newsletter';
import { getRevenue } from '@/lib/revenue';
import { requireUser } from '@/lib/session';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Client } from '@/models/Client';
import { Document } from '@/models/Document';

const ISSUED = ['issued', 'sent', 'paid', 'accepted'];

/** Sums per currency — amounts in different currencies are never added together. */
function byCurrency(rows: { _id: string; total: number }[], locale: string) {
  return rows.filter((r) => r.total !== 0).map((r) => formatMinor(r.total, r._id, locale));
}

export default async function Dashboard({ params }: PageProps<'/[locale]/app'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations('app');
  const td = await getTranslations('dashboard');
  const tDocs = await getTranslations('documents');
  await connectDb();

  const today = todayIn((user as { timeZone?: string }).timeZone);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const [profile, hasClient, issuedCount, invoiced, unpaid, overdueCount, recent, newsletter] = await Promise.all([
    BusinessProfile.findOne({ userId: user.id }).select('defaultCurrency onlinePayments.paypalEmail').lean(),
    Client.exists({ userId: user.id }),
    Document.countDocuments({ userId: user.id, issuedAt: { $exists: true } }),
    Document.aggregate<{ _id: string; total: number }>([
      { $match: { userId: user.id, type: { $in: ['invoice', 'deposit_invoice', 'credit_note'] }, status: { $in: [...ISSUED, 'cancelled'] }, issueDate: { $gte: monthStart } } },
      { $group: { _id: '$currency', total: { $sum: { $cond: [{ $eq: ['$type', 'credit_note'] }, { $multiply: ['$totals.totalExclTax', -1] }, '$totals.totalExclTax'] } } } },
    ]),
    Document.aggregate<{ _id: string; total: number }>([
      { $match: { userId: user.id, type: { $in: ['invoice', 'deposit_invoice'] }, status: { $in: ['issued', 'sent'] } } },
      { $group: { _id: '$currency', total: { $sum: '$amountDue' } } },
    ]),
    Document.countDocuments({ userId: user.id, type: { $in: ['invoice', 'deposit_invoice'] }, status: { $in: ['issued', 'sent'] }, dueDate: { $lt: today }, amountDue: { $gt: 0 } }),
    Document.find({ userId: user.id }).sort({ updatedAt: -1 }).limit(5).lean(),
    newsletterOf(user.id),
  ]);

  const onlinePayments = paypalConfigured();
  const hasPaypal = Boolean(profile?.onlinePayments?.paypalEmail);
  const steps = [
    { key: 'step1', done: Boolean(profile), href: '/app/settings' },
    { key: 'step2', done: Boolean(hasClient), href: '/app/clients/new' },
    { key: 'step3', done: issuedCount > 0, href: '/app/documents/new?type=invoice' },
    // Getting paid from the invoice link: only offered where online payment is available
    ...(onlinePayments ? [{ key: 'step4', done: hasPaypal, href: '/app/settings?tab=payment' }] : []),
  ];
  const doneCount = steps.filter((s) => s.done).length;
  // Shown until everything is set up, but no longer nagging once the user really invoices
  const showChecklist = doneCount < steps.length && issuedCount < 3;
  const revenue = issuedCount > 0 ? await getRevenue(user.id, { today, defaultCurrency: profile?.defaultCurrency }) : null;
  const profit = revenue?.profit ? formatMinor(revenue.profit.total, revenue.currency, locale) : null;
  const invoicedTexts = byCurrency(invoiced, locale);
  const unpaidTexts = byCurrency(unpaid, locale);
  // An empty tile says what will fill it instead of a bare dash
  const tiles = [
    { label: td('revenueMonth'), value: invoicedTexts, hint: invoicedTexts.length ? td('exclTax') : td('revenueEmpty'), href: '/app/documents?type=invoice' },
    { label: td('unpaid'), value: unpaidTexts, hint: unpaidTexts.length ? undefined : td('unpaidEmpty'), href: '/app/documents?status=unpaid' },
    { label: td('overdue'), value: overdueCount > 0 ? [td('overdueCount', { count: overdueCount })] : [], hint: overdueCount > 0 ? undefined : td('overdueEmpty'), href: '/app/documents?status=overdue', alert: overdueCount > 0 },
  ];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t('welcome', { name: user.name.split(' ')[0] })}</h1>
          <p className="mt-1 text-muted">{t('dashboardSubtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/expenses/new" className="grid h-11 place-items-center rounded-xl border border-line bg-surface px-4 font-semibold hover:bg-bg">
            {t('newExpense')}
          </Link>
          <Link href="/app/documents/new?type=quote" className="grid h-11 place-items-center rounded-xl border border-line bg-surface px-4 font-semibold hover:bg-bg">
            {tDocs('newQuote')}
          </Link>
          <Link href="/app/documents/new?type=invoice" className="grid h-11 place-items-center rounded-xl bg-primary px-4 font-semibold text-on-primary hover:brightness-95">
            {tDocs('newInvoice')}
          </Link>
        </div>
      </div>

      {showChecklist && (
        // Getting started, ticked from real data
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="getting-started">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="getting-started" className="font-display text-xl font-bold">
                {t('checklistTitle')}
              </h2>
              <p className="mt-1 max-w-xl text-sm text-muted">{t('checklistText')}</p>
            </div>
            <div className="flex items-center gap-3 text-sm font-semibold">
              <span>{t('checklistProgress', { done: doneCount, total: steps.length })}</span>
              <span aria-hidden className="h-2 w-28 overflow-hidden rounded-full bg-line">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
              </span>
            </div>
          </div>
          <ol className={`mt-5 grid gap-3 sm:grid-cols-2 ${steps.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
            {steps.map((step, i) => {
              const next = !step.done && steps.findIndex((x) => !x.done) === i;
              return (
                <li key={step.key} className={`flex flex-col rounded-xl p-4 ${step.done ? 'bg-primary-soft' : next ? 'border-2 border-ink' : 'border border-line'}`}>
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${step.done ? 'bg-primary-ink text-surface' : next ? 'bg-primary text-on-primary' : 'bg-line text-ink'}`}>
                      {step.done ? '✓' : i + 1}
                    </span>
                    <span className={step.done ? 'text-primary-ink' : ''}>{t(`${step.key}Title`)}</span>
                    {step.done && <span className="sr-only"> — {t('stepDone')}</span>}
                  </span>
                  <span className="mt-1 flex-1 text-sm text-muted">{t(`${step.key}Text`)}</span>
                  {!step.done && (
                    <Link href={step.href} className="mt-3 text-sm font-semibold text-primary-ink hover:underline">
                      {t(`${step.key}Cta`)} <span className="inline-block rtl:-scale-x-100">→</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Link key={tile.label} href={tile.href} className="flex flex-col rounded-2xl border border-line bg-surface p-5 hover:border-primary-ink">
            <p className="text-sm text-muted">{tile.label}</p>
            {tile.value.length ? (
              tile.value.map((v) => (
                <p key={v} className={`tabular mt-1 font-display text-2xl font-extrabold ${tile.alert ? 'text-loss' : ''}`}>
                  {v}
                </p>
              ))
            ) : (
              <p className="tabular mt-1 font-display text-2xl font-extrabold text-muted/60">0</p>
            )}
            {tile.hint && <p className="mt-1 text-xs text-muted">{tile.hint}</p>}
          </Link>
        ))}
        {/* What the seller keeps: invoiced − costs − expenses (revenue page) */}
        <Link href="/app/revenue" className="flex flex-col rounded-2xl bg-slate-900 p-5 text-white hover:ring-2 hover:ring-primary">
          <p className="text-sm text-slate-300">{td('profitYear', { year: today.getUTCFullYear() })}</p>
          <p className="tabular mt-1 font-display text-2xl font-extrabold text-primary">{profit ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-300">{profit ? td('profitHint') : td('profitEmpty')}</p>
        </Link>
      </section>

      {onlinePayments && !hasPaypal && !showChecklist && (
        <aside className="flex flex-col gap-3 rounded-2xl border border-primary/50 bg-primary-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">{td('paypalTip')}</p>
          <Link href="/app/settings?tab=payment" className="shrink-0 text-sm font-semibold text-primary-ink hover:underline">
            {td('paypalTipLink')} <span className="inline-block rtl:-scale-x-100">→</span>
          </Link>
        </aside>
      )}

      {/* Asked once to accounts that never chose (sign-up box came later, or Google sign-up) */}
      {!newsletter && <NewsletterCard />}

      {issuedCount > 0 && (
        <Link href="/app/revenue" className="-mt-2 self-end text-sm font-semibold text-primary-ink hover:underline">
          {td('revenueLink')} <span className="inline-block rtl:-scale-x-100">→</span>
        </Link>
      )}

      {recent.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-display text-lg font-bold">{td('recent')}</h2>
            <Link href="/app/documents" className="text-sm font-medium text-primary-ink hover:underline">
              {td('seeAll')}
            </Link>
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {recent.map((d) => (
              <li key={String(d._id)}>
                <Link href={`/app/documents/${d._id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-bg">
                  <span className="min-w-0 truncate">
                    <span className="text-xs font-medium uppercase text-muted">{tDocs(`types.${d.type}`)}</span> <strong>{d.number ?? tDocs('draftLabel')}</strong>
                    {d.buyer?.name ? <span className="text-muted"> · {d.buyer.name}</span> : null}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular font-semibold">{formatMinor(d.totals?.totalInclTax ?? 0, d.currency, locale)}</span>
                    <StatusBadge status={displayStatus(d, today)} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {issuedCount > 0 && <ReferralCard userId={user.id} />}

      {/* Asked once the user has really used it */}
      {issuedCount >= 3 && (
      <aside className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{td('reviewPrompt')}</p>
        <Link href={{ pathname: '/reviews', query: { kit: 'pro' }, hash: 'write' }} className="shrink-0 text-sm font-semibold text-primary-ink hover:underline">
          {td('reviewLink')}
        </Link>
      </aside>
      )}
    </div>
  );
}
