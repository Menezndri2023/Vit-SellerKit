'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';

export type Plan = { name: string; price: string; period: string; note?: string; features: string[]; cta: string; href: string; external: boolean };

function Check() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-primary-ink">
      <path fill="currentColor" d="M8 13.6 4.4 10l-1.4 1.4L8 16.4l9-9L15.6 6z" />
    </svg>
  );
}

/** Three cards; the Pro card switches between yearly (default, when sold) and monthly. */
export default function PricingPlans(props: {
  title: string;
  subtitle: string;
  popular: string;
  labels: { toggle: string; monthly: string; annual: string };
  free: Plan;
  monthly: Plan;
  annual: Plan | null;
  lifetime: Plan;
}) {
  const { annual } = props;
  const [period, setPeriod] = useState<'annual' | 'monthly'>(annual ? 'annual' : 'monthly');
  const pro = period === 'annual' && annual ? annual : props.monthly;
  const plans = [
    { plan: props.free, highlight: false },
    { plan: pro, highlight: true },
    { plan: props.lifetime, highlight: false },
  ];
  const tab = (value: 'annual' | 'monthly', label: string) => (
    <button
      type="button"
      aria-pressed={period === value}
      onClick={() => setPeriod(value)}
      className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${period === value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{props.title}</h2>
          <p className="mt-2 text-muted">{props.subtitle}</p>
        </div>
        {annual && (
          <div role="group" aria-label={props.labels.toggle} className="flex rounded-xl bg-line/60 p-1">
            {tab('monthly', props.labels.monthly)}
            {tab('annual', props.labels.annual)}
          </div>
        )}
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {plans.map(({ plan: p, highlight }) => (
          <div key={p.name} className={`relative flex flex-col rounded-2xl border bg-surface p-6 sm:p-7 ${highlight ? 'border-ink ring-1 ring-ink md:-my-2 md:py-9' : 'border-line'}`}>
            {highlight && <span className="absolute -top-3.5 start-6 rounded-full bg-primary px-3 py-1 text-xs font-bold text-on-primary">{props.popular}</span>}
            <h3 className="font-display text-lg font-bold">{p.name}</h3>
            <p className="mt-4">
              <span className="font-display text-5xl font-extrabold tracking-tight">{p.price}</span> <span className="text-muted">{p.period}</span>
            </p>
            {p.note && <p className="mt-1 text-sm font-medium text-primary-ink">{p.note}</p>}
            <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check />
                  {f}
                </li>
              ))}
            </ul>
            {p.external ? (
              <a href={p.href} target="_blank" rel="noopener" className={`mt-7 grid h-12 place-items-center rounded-xl font-semibold ${highlight ? 'bg-primary text-on-primary hover:brightness-95' : 'border border-line hover:bg-bg'}`}>
                {p.cta}
              </a>
            ) : (
              <Link href={p.href} className={`mt-7 grid h-12 place-items-center rounded-xl font-semibold ${highlight ? 'bg-primary text-on-primary hover:brightness-95' : 'border border-line hover:bg-bg'}`}>
                {p.cta}
              </Link>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
