'use client';

import { useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { chooseNewsletter } from '@/app/[locale]/app/newsletter-actions';

/** Settings → Account: current state and a switch. */
export function NewsletterSection({ on }: { on: boolean }) {
  const t = useTranslations('newsletter');
  const [pending, start] = useTransition();
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="newsletter-title">
      <h2 id="newsletter-title" className="font-display text-lg font-bold">
        {t('title')}
      </h2>
      <p className="mt-1 text-sm text-muted">{t('text')}</p>
      <p className="mt-4 text-sm font-medium" role="status">
        {on ? t('statusOn') : t('statusOff')}
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => chooseNewsletter(!on, 'settings'))}
        className={`mt-3 inline-flex h-11 items-center rounded-xl px-4 font-semibold disabled:opacity-60 ${on ? 'border border-line hover:bg-bg' : 'bg-primary text-on-primary hover:brightness-95'}`}
      >
        {on ? t('unsubscribe') : t('subscribe')}
      </button>
    </section>
  );
}

/** Dashboard, once, for accounts that were never asked (created before the sign-up box, or with Google). */
export function NewsletterCard() {
  const t = useTranslations('newsletter');
  const [pending, start] = useTransition();
  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="newsletter-card">
      <div>
        <h2 id="newsletter-card" className="font-display font-bold">
          {t('cardTitle')}
        </h2>
        <p className="mt-1 text-sm text-muted">{t('cardText')}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" disabled={pending} onClick={() => start(() => chooseNewsletter(true, 'dashboard'))} className="h-11 rounded-xl bg-primary px-4 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60">
          {t('cardYes')}
        </button>
        <button type="button" disabled={pending} onClick={() => start(() => chooseNewsletter(false, 'dashboard'))} className="h-11 rounded-xl border border-line px-4 font-medium hover:bg-bg disabled:opacity-60">
          {t('cardNo')}
        </button>
      </div>
    </aside>
  );
}
