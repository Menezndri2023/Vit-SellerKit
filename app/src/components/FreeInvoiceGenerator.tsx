'use client';

import { cloneElement, useEffect, useId, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { track } from '@vercel/analytics';
import { Link } from '@/i18n/navigation';
import { countryRules, localized, type CountryOption } from '@/lib/countries';
import { FREE_INVOICE_KEY as STORAGE_KEY } from '@/lib/documents/free-invoice-import';
import { computeTotals } from '@/lib/documents/totals';
import { CURRENCY_OPTIONS, formatMinor, parseAmount } from '@/lib/money';

type Party = { name: string; line1: string; postalCode: string; city: string; country: string; email: string; phone: string; ids: Record<string, string> };
type Line = { description: string; qty: string; unitPrice: string; taxRate: string };
type Regime = 'standard' | 'franchise' | 'not_registered';
type State = {
  type: 'invoice' | 'quote';
  lang: 'en' | 'fr' | 'es';
  currency: string;
  number: string;
  issueDate: string;
  dueDate: string;
  seller: Party & { vatRegime: Regime };
  buyer: Party & { kind: 'business' | 'individual' };
  lines: Line[];
  notes: string;
  operation: 'goods' | 'services' | 'mixed';
};

const MAX_LINES = 30;
const control =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-base text-ink outline-none transition focus:border-primary-ink focus:ring-2 focus:ring-primary/40';
const card = 'rounded-2xl border border-line bg-surface p-5 sm:p-6';

const today = () => new Date().toISOString().slice(0, 10);
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const emptyParty = (country: string): Party => ({ name: '', line1: '', postalCode: '', city: '', country, email: '', phone: '', ids: {} });
const defaultRate = (country: string, regime: Regime) => (regime === 'standard' ? String(countryRules(country).taxRates[0] ?? 0) : '0');
const currencyFor = (country: string) => (CURRENCY_OPTIONS.includes(countryRules(country).currency) ? countryRules(country).currency : 'USD');
const num = (v: string) => Number(v.replace(',', '.'));

function initialState(locale: string, country: string): State {
  return {
    type: 'invoice',
    lang: locale === 'fr' ? 'fr' : 'en',
    currency: currencyFor(country),
    number: `${new Date().getFullYear()}-001`,
    issueDate: today(),
    dueDate: inDays(30),
    seller: { ...emptyParty(country), vatRegime: 'standard' },
    buyer: { ...emptyParty(country), kind: 'business' },
    lines: [{ description: '', qty: '1', unitPrice: '', taxRate: defaultRate(country, 'standard') }],
    notes: '',
    operation: 'services',
  };
}

/** "2026-007" → "2026-008": the next number keeps the prefix and the zero padding. */
function nextNumber(n: string): string {
  const m = /^(.*?)(\d+)(\D*)$/.exec(n);
  if (!m) return n;
  return `${m[1]}${String(Number(m[2]) + 1).padStart(m[2].length, '0')}${m[3]}`;
}

export default function FreeInvoiceGenerator({ country, countries }: { country: string; countries: CountryOption[] }) {
  const t = useTranslations('freeInvoice');
  const locale = useLocale();
  const [s, setS] = useState<State>(() => initialState(locale, country));
  const [status, setStatus] = useState<'idle' | 'busy' | 'done' | 'error' | 'limited'>('idle');
  const [badLine, setBadLine] = useState<number | null>(null);
  const uid = useId();

  // The seller's details, document settings and last number are remembered on this device only.
  // `last` (the whole invoice) is there to continue it after signing up (components/app/ResumeInvoice)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring browser-only storage after hydration
      if (saved?.seller) setS((prev) => ({ ...prev, seller: { ...prev.seller, ...saved.seller }, currency: saved.currency ?? prev.currency, lang: saved.lang ?? prev.lang, number: saved.number ? nextNumber(saved.number) : prev.number }));
    } catch {}
  }, []);

  const set = <K extends keyof State>(key: K, value: State[K]) => setS((p) => ({ ...p, [key]: value }));
  const setParty = <R extends 'seller' | 'buyer'>(role: R, patch: Partial<State[R]>) => setS((p) => ({ ...p, [role]: { ...p[role], ...patch } }));
  const setLine = (i: number, patch: Partial<Line>) => setS((p) => ({ ...p, lines: p.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));

  const regime = s.seller.vatRegime;
  const prices = s.lines.map((l) => parseAmount(l.unitPrice || '0', s.currency));
  const totals = computeTotals(
    s.lines.map((l, i) => {
      const rate = num(l.taxRate) || 0;
      return { qty: num(l.qty) || 0, unitPrice: prices[i] ?? 0, discountPct: 0, vatCategory: regime === 'standard' && rate > 0 ? 'S' : 'Z', taxRate: regime === 'standard' ? rate : 0 };
    }),
  );
  const money = (minor: number) => formatMinor(minor, s.currency, locale);
  const lang = locale === 'fr' ? 'fr' : 'en';
  const taxLabel = localized(countryRules(s.seller.country).taxLabel, lang);

  function changeSellerCountry(code: string) {
    setS((p) => ({
      ...p,
      seller: { ...p.seller, country: code, ids: {} },
      buyer: p.buyer.name || p.buyer.city ? p.buyer : { ...p.buyer, country: code },
      currency: currencyFor(code),
      lines: p.lines.map((l) => ({ ...l, taxRate: defaultRate(code, p.seller.vatRegime) })),
    }));
  }

  function changeRegime(r: Regime) {
    setS((p) => ({ ...p, seller: { ...p.seller, vatRegime: r }, lines: p.lines.map((l) => ({ ...l, taxRate: defaultRate(p.seller.country, r) })) }));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const bad = prices.findIndex((p, i) => p === null || p < 0 || !s.lines[i].unitPrice.trim());
    if (bad >= 0) return setBadLine(bad);
    setBadLine(null);
    setStatus('busy');
    const ids = (p: Party) => Object.entries(p.ids).map(([scheme, value]) => ({ scheme, value: value.trim() })).filter((i) => i.value);
    const body = {
      ...s,
      website: (e.currentTarget.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '',
      seller: { ...s.seller, ids: ids(s.seller) },
      buyer: { ...s.buyer, ids: ids(s.buyer) },
      lines: s.lines.map((l) => ({ description: l.description, qty: num(l.qty), unitPrice: l.unitPrice, taxRate: regime === 'standard' ? num(l.taxRate) || 0 : 0 })),
    };
    const res = await fetch('/api/free-invoice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (!res?.ok) {
      const err = res ? await res.json().catch(() => null) : null;
      if (err?.error === 'amount' && typeof err.line === 'number') setBadLine(err.line);
      return setStatus(res?.status === 429 ? 'limited' : 'error');
    }
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: `${s.number.replace(/[^A-Za-z0-9._-]/g, '_')}.pdf` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ seller: s.seller, currency: s.currency, lang: s.lang, number: s.number, last: s }));
    } catch {}
    track('free_invoice_download', { type: s.type, lang: s.lang, country: s.seller.country });
    setStatus('done');
  }

  // Label linked by id (a wrapping <label> would put every <option> in a select's accessible name)
  let fieldCount = 0;
  const field = (label: string, input: React.ReactElement<{ id?: string }>, className = '', key?: string) => {
    const id = `${uid}-f${fieldCount++}`;
    return (
      <div key={key} className={`flex flex-col gap-1.5 text-sm font-medium ${className}`}>
        <label htmlFor={id}>{label}</label>
        {cloneElement(input, { id })}
      </div>
    );
  };

  function PartyFields({ role }: { role: 'seller' | 'buyer' }) {
    const p = s[role];
    const showIds = role === 'seller' || s.buyer.kind === 'business';
    const schemes = showIds ? countryRules(p.country).idSchemes.filter((x) => x[role]) : [];
    const on = (key: keyof Party) => (e: React.ChangeEvent<HTMLInputElement>) => setParty(role, { [key]: e.target.value } as Partial<State[typeof role]>);
    return (
      <div className="mt-2 grid gap-4 sm:grid-cols-2">
        {field(t(role === 'seller' ? 'sellerName' : 'buyerName'), <input required maxLength={120} value={p.name} onChange={on('name')} className={control} autoComplete={role === 'seller' ? 'organization' : 'off'} />, 'sm:col-span-2')}
        {field(t('address'), <input required maxLength={200} value={p.line1} onChange={on('line1')} className={control} />, 'sm:col-span-2')}
        {field(t('postalCode'), <input maxLength={20} value={p.postalCode} onChange={on('postalCode')} className={control} />)}
        {field(t('city'), <input required maxLength={80} value={p.city} onChange={on('city')} className={control} />)}
        {field(
          t('country'),
          <select value={p.country} onChange={(e) => (role === 'seller' ? changeSellerCountry(e.target.value) : setParty('buyer', { country: e.target.value, ids: {} }))} className={control}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>,
          'sm:col-span-2',
        )}
        {field(`${t('email')} (${t('optional')})`, <input type="email" maxLength={254} value={p.email} onChange={on('email')} className={control} />)}
        {role === 'seller' && field(`${t('phone')} (${t('optional')})`, <input maxLength={40} value={p.phone} onChange={on('phone')} className={control} />)}
        {schemes.map((x) =>
          field(
            `${localized(x.label, lang)} (${t('optional')})`,
            <input maxLength={60} placeholder={x.placeholder} value={p.ids[x.scheme] ?? ''} onChange={(e) => setParty(role, { ids: { ...p.ids, [x.scheme]: e.target.value } } as Partial<State[typeof role]>)} className={control} />,
            '',
            x.scheme,
          ),
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="flex flex-col gap-6">
        <fieldset className={card}>
          <legend className="px-1 font-display text-lg font-bold">{t('document')}</legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            {field(
              t('type'),
              <select value={s.type} onChange={(e) => set('type', e.target.value as State['type'])} className={control}>
                <option value="invoice">{t('typeInvoice')}</option>
                <option value="quote">{t('typeQuote')}</option>
              </select>,
            )}
            {field(
              t('lang'),
              <select value={s.lang} onChange={(e) => set('lang', e.target.value as State['lang'])} className={control}>
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="es">Español</option>
              </select>,
            )}
            {field(t('number'), <input required maxLength={40} value={s.number} onChange={(e) => set('number', e.target.value)} className={control} />)}
            {field(
              t('currency'),
              <select value={s.currency} onChange={(e) => set('currency', e.target.value)} className={control}>
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>,
            )}
            {field(t('issueDate'), <input type="date" required value={s.issueDate} onChange={(e) => set('issueDate', e.target.value)} className={control} />)}
            {field(t(s.type === 'invoice' ? 'dueDate' : 'validUntil'), <input type="date" value={s.dueDate} onChange={(e) => set('dueDate', e.target.value)} className={control} />)}
          </div>
        </fieldset>

        <fieldset className={card}>
          <legend className="px-1 font-display text-lg font-bold">{t('from')}</legend>
          {PartyFields({ role: 'seller' })}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field(
              t('vatRegime', { tax: taxLabel }),
              <select value={regime} onChange={(e) => changeRegime(e.target.value as Regime)} className={control}>
                <option value="standard">{t('regimeStandard', { tax: taxLabel })}</option>
                {countryRules(s.seller.country).franchiseMention && <option value="franchise">{t('regimeFranchise')}</option>}
                <option value="not_registered">{t('regimeNone', { tax: taxLabel })}</option>
              </select>,
              'sm:col-span-2',
            )}
            {s.seller.country === 'FR' &&
              s.type === 'invoice' &&
              field(
                t('operation'),
                <select value={s.operation} onChange={(e) => set('operation', e.target.value as State['operation'])} className={control}>
                  <option value="services">{t('opServices')}</option>
                  <option value="goods">{t('opGoods')}</option>
                  <option value="mixed">{t('opMixed')}</option>
                </select>,
                'sm:col-span-2',
              )}
          </div>
          <p className="mt-3 text-xs text-muted">{t('remembered')}</p>
        </fieldset>

        <fieldset className={card}>
          <legend className="px-1 font-display text-lg font-bold">{t('to')}</legend>
          <div className="mt-2 flex gap-2" role="radiogroup" aria-label={t('to')}>
            {(['business', 'individual'] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={s.buyer.kind === k}
                onClick={() => setParty('buyer', { kind: k })}
                className={`rounded-xl border px-4 py-2 text-sm font-medium ${s.buyer.kind === k ? 'border-ink bg-ink text-bg' : 'border-line text-muted hover:bg-bg'}`}
              >
                {t(k === 'business' ? 'kindBusiness' : 'kindIndividual')}
              </button>
            ))}
          </div>
          {PartyFields({ role: 'buyer' })}
        </fieldset>

        <fieldset className={card}>
          <legend className="px-1 font-display text-lg font-bold">{t('items')}</legend>
          <div className="mt-2 flex flex-col gap-4">
            {s.lines.map((l, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[minmax(0,1fr)_80px_120px_80px_auto] sm:items-end sm:border-0 sm:p-0">
                {field(t('description'), <input required maxLength={300} value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} className={control} />)}
                {field(t('qty'), <input required inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} className={control} />)}
                {field(
                  t('unitPrice'),
                  <input
                    required
                    inputMode="decimal"
                    value={l.unitPrice}
                    onChange={(e) => setLine(i, { unitPrice: e.target.value })}
                    aria-invalid={badLine === i}
                    className={`${control} ${badLine === i ? 'border-loss' : ''}`}
                  />,
                )}
                {field(`${taxLabel} %`, <input inputMode="decimal" disabled={regime !== 'standard'} value={regime === 'standard' ? l.taxRate : '0'} onChange={(e) => setLine(i, { taxRate: e.target.value })} className={`${control} disabled:opacity-50`} />)}
                <button
                  type="button"
                  onClick={() => set('lines', s.lines.filter((_, j) => j !== i))}
                  disabled={s.lines.length === 1}
                  aria-label={t('removeLine')}
                  className="h-12 rounded-xl px-3 text-muted hover:bg-bg disabled:invisible"
                >
                  ✕
                </button>
                {badLine === i && <p className="text-xs text-loss sm:col-span-5">{t('badAmount')}</p>}
              </div>
            ))}
          </div>
          {s.lines.length < MAX_LINES && (
            <button
              type="button"
              onClick={() => set('lines', [...s.lines, { description: '', qty: '1', unitPrice: '', taxRate: defaultRate(s.seller.country, regime) }])}
              className="mt-4 rounded-xl border border-line px-4 py-2 text-sm font-medium hover:bg-bg"
            >
              + {t('addLine')}
            </button>
          )}
          <label className="mt-6 flex flex-col gap-1.5 text-sm font-medium">
            <span>
              {t('notes')} <span className="font-normal text-muted">({t('optional')})</span>
            </span>
            <textarea rows={3} maxLength={1000} value={s.notes} onChange={(e) => set('notes', e.target.value)} placeholder={t('notesPlaceholder')} className={`${control} h-auto py-3`} />
          </label>
        </fieldset>
        {/* Honeypot: hidden from people, filled by bots */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      </div>

      <aside className={`${card} flex flex-col gap-4 lg:sticky lg:top-6`} aria-live="polite">
        <h2 className="font-display text-lg font-bold">{t('summary')}</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t('subtotal')}</dt>
            <dd className="whitespace-nowrap">{money(totals.totalExclTax)}</dd>
          </div>
          {totals.totalTax > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{taxLabel}</dt>
              <dd className="whitespace-nowrap">{money(totals.totalTax)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t border-line pt-2 text-base font-bold">
            <dt>{t('total')}</dt>
            <dd className="whitespace-nowrap">{money(totals.totalInclTax)}</dd>
          </div>
        </dl>
        <button type="submit" disabled={status === 'busy'} className="h-12 rounded-xl bg-primary px-6 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60">
          {status === 'busy' ? t('generating') : t(s.type === 'invoice' ? 'downloadInvoice' : 'downloadQuote')}
        </button>
        {status === 'error' && <p className="text-sm text-loss">{t('error')}</p>}
        {status === 'limited' && <p className="text-sm text-loss">{t('limited')}</p>}
        <p className="text-xs text-muted">{t('privacy')}</p>
        {status === 'done' && (
          <div className="rounded-xl bg-primary-soft p-4 text-sm text-primary-ink">
            <p className="font-semibold">{t('doneTitle')}</p>
            <p className="mt-1">{t('doneText')}</p>
            <Link href="/signup" className="mt-3 inline-block font-semibold underline">
              {t('doneCta')}
            </Link>
          </div>
        )}
      </aside>
    </form>
  );
}
