import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EmptyState, NewButton } from '@/components/app/ListPage';
import { PageHeader } from '@/components/form/fields';
import { Link } from '@/i18n/navigation';
import { connectDb } from '@/lib/db';
import { todayIn } from '@/lib/documents/service';
import { fmtLocale } from '@/lib/intl';
import { formatMinor } from '@/lib/money';
import { requireUser } from '@/lib/session';
import { Expense } from '@/models/Expense';

const yearRange = (y: number) => ({ $gte: new Date(Date.UTC(y, 0, 1)), $lt: new Date(Date.UTC(y + 1, 0, 1)) });

/** Sums per currency (amounts in different currencies are never added together). */
function byCurrency(items: { amount: number; currency: string }[]) {
  const m = new Map<string, number>();
  for (const i of items) m.set(i.currency, (m.get(i.currency) ?? 0) + i.amount);
  return [...m.entries()];
}

export default async function ExpensesPage({ params, searchParams }: PageProps<'/[locale]/app/expenses'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations('expenses');
  const sp = await searchParams;
  await connectDb();

  const thisYear = todayIn((user as { timeZone?: string }).timeZone).getUTCFullYear();
  const yearRows = await Expense.aggregate<{ _id: number }>([{ $match: { userId: user.id } }, { $group: { _id: { $year: '$date' } } }, { $sort: { _id: -1 } }]);
  if (!yearRows.length) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <EmptyState title={t('emptyTitle')} text={t('emptyText')} cta={t('new')} href="/app/expenses/new" />
      </div>
    );
  }
  const years = [...new Set([thisYear, ...yearRows.map((r) => r._id)])].sort((a, b) => b - a);
  const asked = Number(sp.year);
  const year = years.includes(asked) ? asked : thisYear;
  const expenses = await Expense.find({ userId: user.id, date: yearRange(year) }).sort({ date: -1, createdAt: -1 }).limit(2000).lean();

  const money = (minor: number, currency: string) => formatMinor(minor, currency, locale);
  const monthName = new Intl.DateTimeFormat(fmtLocale(locale), { month: 'long', timeZone: 'UTC' });
  const dayFmt = new Intl.DateTimeFormat(fmtLocale(locale), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const months = new Map<number, typeof expenses>();
  for (const e of expenses) {
    const m = new Date(e.date).getUTCMonth();
    months.set(m, [...(months.get(m) ?? []), e]);
  }
  const categories = new Map<string, { amount: number; currency: string }[]>();
  for (const e of expenses) categories.set(e.category ?? 'other', [...(categories.get(e.category ?? 'other') ?? []), e]);
  const pill = (active: boolean) => `rounded-full border px-3 py-1 text-sm font-medium ${active ? 'border-primary-ink bg-primary-soft text-primary-ink' : 'border-line bg-surface text-muted hover:text-ink'}`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} action={<NewButton href="/app/expenses/new" label={t('new')} />} />

      <nav aria-label={t('years')} className="flex flex-wrap items-center gap-2">
        {years.map((y) => (
          <Link key={y} href={{ pathname: '/app/expenses', query: { year: String(y) } }} className={pill(y === year)} aria-current={y === year ? 'page' : undefined}>
            {y}
          </Link>
        ))}
        <Link href={{ pathname: '/app/revenue', query: { year: String(year) } }} className="ms-auto text-sm font-medium text-primary-ink hover:underline">
          {t('seeProfit')}
        </Link>
      </nav>

      <section className="tabular grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">{t('total', { year })}</p>
          {expenses.length ? (
            byCurrency(expenses).map(([c, v]) => (
              <p key={c} className="mt-1 font-display text-2xl font-extrabold">
                {money(v, c)}
              </p>
            ))
          ) : (
            <p className="mt-1 font-display text-2xl font-extrabold">—</p>
          )}
          <p className="text-xs text-muted">{t('count', { count: expenses.length })}</p>
        </div>
        {categories.size > 0 && (
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{t('byCategory')}</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {[...categories.entries()]
                .map(([cat, items]) => ({ cat, sums: byCurrency(items) }))
                .sort((a, b) => b.sums[0][1] - a.sums[0][1])
                .map(({ cat, sums }) => (
                  <li key={cat} className="flex justify-between gap-4">
                    <span>{t(`categories.${cat}` as 'categories.other')}</span>
                    <span className="font-semibold">{sums.map(([c, v]) => money(v, c)).join(' · ')}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </section>

      {expenses.length === 0 ? (
        <p className="text-muted">{t('noneThisYear')}</p>
      ) : (
        [...months.entries()].map(([m, items]) => (
          <section key={m}>
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <h2 className="font-display text-lg font-bold capitalize">{monthName.format(new Date(Date.UTC(year, m, 1)))}</h2>
              <p className="tabular text-sm font-semibold text-muted">{byCurrency(items).map(([c, v]) => money(v, c)).join(' · ')}</p>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {items.map((e) => (
                <li key={String(e._id)}>
                  <Link href={`/app/expenses/${e._id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-bg">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{e.label}</p>
                      <p className="truncate text-sm text-muted">
                        {dayFmt.format(new Date(e.date))} · {t(`categories.${e.category ?? 'other'}` as 'categories.other')}
                      </p>
                    </div>
                    <p className="tabular shrink-0 font-semibold">{money(e.amount, e.currency)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
