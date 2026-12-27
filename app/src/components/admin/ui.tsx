import { Link } from '@/i18n/navigation';

export const control = 'h-11 w-full rounded-xl border border-line bg-surface px-3 text-base outline-none focus:border-primary-ink focus:ring-2 focus:ring-primary/40';
export const primaryBtn = 'h-11 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60';
export const secondaryBtn = 'inline-grid h-11 place-items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-bg disabled:opacity-60';

export function Title({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between [&>span]:self-start sm:[&>span]:self-end">
      <div className="min-w-0">
        <h1 className="truncate font-display text-3xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ title, hint, children, className = '' }: { title?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-5 sm:p-6 ${className}`}>
      {title && <h2 className="font-display text-lg font-bold">{title}</h2>}
      {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      <div className={title ? 'mt-4' : ''}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="tabular mt-1 font-display text-2xl font-extrabold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Chip({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'good' | 'warn' | 'bad' }) {
  const tones = { muted: 'bg-line/60 text-ink', good: 'bg-profit/15 text-profit', warn: 'bg-warn/15 text-warn', bad: 'bg-loss/15 text-loss' };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Filters as links: shareable, and they work with the browser's Back button. */
export function Filters({ label, items, current, href }: { label: string; items: { key: string; label: string; n: number }[]; current: string; href: (key: string) => string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link key={i.key} href={href(i.key)} aria-current={i.key === current ? 'true' : undefined} className={`rounded-full border px-3.5 py-2 text-sm font-medium ${i.key === current ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:text-ink'}`}>
          {i.label} <span className="tabular opacity-70">{i.n}</span>
        </Link>
      ))}
    </nav>
  );
}

export const dateFr = (d: Date | string | null | undefined, time = false) => (d ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}), timeZone: 'Africa/Casablanca' }).format(new Date(d)) : '—');
export const moneyFr = (cents: number, currency?: string | null) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: currency || 'USD' }).format(cents / 100);
