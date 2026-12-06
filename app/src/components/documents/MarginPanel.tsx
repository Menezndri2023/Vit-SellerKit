import { getLocale, getTranslations } from 'next-intl/server';
import { computeMargin, formatPct, showsMargin, type MarginLine } from '@/lib/documents/margin';
import { formatMinor } from '@/lib/money';

/** "What you keep" on an issued quote or invoice. Owner's page only: never on the PDF or the shared page. */
export default async function MarginPanel({ type, lines, currency }: { type: string; lines: MarginLine[]; currency: string }) {
  if (!showsMargin(type, lines)) return null;
  const t = await getTranslations('documents.editor');
  const locale = await getLocale();
  const m = computeMargin(lines);
  const money = (minor: number) => formatMinor(minor, currency, locale);
  return (
    <section className="tabular rounded-2xl border border-line bg-primary-soft p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">{t('kept')}</h2>
        <p className={`font-display text-2xl font-extrabold ${m.kept < 0 ? 'text-loss' : ''}`}>
          {money(m.kept)}
          {m.pct !== null && <span className="ms-1 text-base font-semibold">({formatPct(m.pct, locale)})</span>}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">{t('keptHint', { cost: money(m.cost) })}</p>
      {m.missingCost > 0 && <p className="mt-1 text-sm text-muted">{t('keptMissing', { count: m.missingCost })}</p>}
    </section>
  );
}
