import { getLocale, getTranslations } from 'next-intl/server';

/**
 * Product pictures of the home page, drawn in HTML from the real screens (crisp at any size,
 * translated, light in weight). Demo names and amounts only: never presented as real customers.
 */

function money(locale: string) {
  // The currency a visitor of this language most likely invoices in
  const currency = locale === 'en' ? 'USD' : locale === 'ar' ? 'MAD' : 'EUR';
  const f = new Intl.NumberFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { style: 'currency', currency, maximumFractionDigits: 0 });
  return (n: number) => f.format(n);
}

export async function HeroPreview() {
  const t = await getTranslations('home.preview');
  const m = money(await getLocale());
  const rows = [
    { name: t('r1'), status: t('r1s'), tone: 'text-primary-ink' },
    { name: t('r2'), status: t('r2s'), tone: 'text-amber-700 dark:text-amber-400' },
    { name: t('r3'), status: t('r3s'), tone: 'text-muted' },
  ];
  return (
    <figure aria-label={t('label')} className="overflow-hidden rounded-t-2xl bg-surface text-ink shadow-[0_-12px_60px_rgba(163,230,53,0.18)]">
      <div aria-hidden className="flex gap-1.5 bg-bg px-4 py-3">
        <span className="size-2.5 rounded-full bg-line" />
        <span className="size-2.5 rounded-full bg-line" />
        <span className="size-2.5 rounded-full bg-line" />
      </div>
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-lg font-bold">{t('hello')}</span>
          <span className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-on-primary">{t('newInvoice')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Kpi label={t('collected')} value={m(4860)} />
          <Kpi label={t('due')} value={m(2150)} />
          <Kpi label={t('profit')} value={m(31420)} highlight />
        </div>
        <ul className="divide-y divide-line rounded-xl border border-line text-sm">
          {rows.map((r) => (
            <li key={r.name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
              <span>{r.name}</span>
              <span className={`font-semibold ${r.tone}`}>{r.status}</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

function Kpi({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${highlight ? 'border-primary/50 bg-primary-soft' : 'border-line'}`}>
      <p className={`text-[11px] leading-tight sm:text-xs ${highlight ? 'text-primary-ink' : 'text-muted'}`}>{label}</p>
      <p className="mt-1 font-display text-base font-extrabold tabular-nums sm:text-xl">{value}</p>
    </div>
  );
}

/** Small picture of each of the four pillars. */
export async function PillarVisual({ n }: { n: 1 | 2 | 3 | 4 }) {
  const t = await getTranslations('home.v');
  const m = money(await getLocale());
  const box = 'mt-6 rounded-xl border border-line bg-surface p-4 text-sm';
  if (n === 1)
    return (
      <div aria-hidden className={box}>
        <div className="flex justify-between font-semibold">
          <span>{t('line')}</span>
          <span className="tabular-nums">{m(900)}</span>
        </div>
        <div className="mt-2 flex justify-between text-muted">
          <span>{t('cost')}</span>
          <span className="tabular-nums">{m(280)}</span>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-lg bg-primary-soft px-3 py-2 font-semibold text-primary-ink">
          <span>
            {t('margin')} · {t('private')}
          </span>
          <span className="tabular-nums">{m(620)} · 69 %</span>
        </div>
      </div>
    );
  if (n === 2)
    return (
      <div aria-hidden className={`${box} flex items-center gap-3`}>
        <span className="rounded-lg border border-line px-3 py-2 text-muted">{t('quote')}</span>
        <span className="rounded-lg bg-primary px-3 py-2 font-bold text-on-primary">{t('toInvoice')}</span>
      </div>
    );
  if (n === 3)
    return (
      <div aria-hidden className={`${box} flex flex-wrap items-center justify-between gap-3`}>
        <span className="font-display text-xl font-extrabold tabular-nums">{m(1440)}</span>
        <span className="rounded-lg bg-[#ffc439] px-4 py-2 font-bold text-[#0f172a]">{t('pay')}</span>
        <span className="font-semibold text-primary-ink">{t('paid')}</span>
      </div>
    );
  const rows: [string, string][] = [
    [t('invoiced'), m(48200)],
    [`− ${t('costs')}`, m(9300)],
    [`− ${t('expenses')}`, m(7480)],
  ];
  return (
    <div aria-hidden className="mt-6 rounded-xl bg-white/5 p-4 text-sm ring-1 ring-white/10">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between py-1 text-slate-300">
          <span>{k}</span>
          <span className="tabular-nums">{v}</span>
        </div>
      ))}
      <div className="mt-2 flex justify-between border-t border-white/15 pt-2 font-display text-lg font-extrabold text-primary">
        <span>{t('kept')}</span>
        <span className="tabular-nums">{m(31420)}</span>
      </div>
    </div>
  );
}
