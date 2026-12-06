'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { savePaypalEmail, type OnlinePaymentState } from '@/app/[locale]/app/settings/payment-actions';
import { Link } from '@/i18n/navigation';
import { Alert } from '../auth/ui';
import { Input } from '../form/fields';

/** Settings: clients pay invoices online, the money goes straight to the user's PayPal account (Pro). */
export default function OnlinePaymentsSection({ paypalEmail, isPro }: { paypalEmail?: string; isPro: boolean }) {
  const t = useTranslations('onlinePayments');
  const [state, action, pending] = useActionState<OnlinePaymentState, FormData>(savePaypalEmail, {});
  return (
    <section id="online-payments" className="scroll-mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="online-payments-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="online-payments-title" className="font-display text-lg font-bold">
          {t('title')}
        </h2>
        <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-on-primary">Pro</span>
      </div>
      <p className="mt-1 text-sm text-muted">{t('intro')}</p>
      <ul className="mt-3 list-disc ps-5 text-sm text-muted">
        <li>{t('direct')}</li>
        <li>{t('auto')}</li>
        <li>{t('currencies')}</li>
      </ul>
      {state.error && (
        <div className="mt-3">
          <Alert tone="error">{t(`errors.${state.error}`)}</Alert>
        </div>
      )}
      {isPro ? (
        <form action={action} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input name="paypalEmail" type="email" label={t('paypalEmail')} hint={t('paypalEmailHint')} defaultValue={paypalEmail} maxLength={254} autoComplete="email" optional wrapperClass="sm:flex-1" />
          <button type="submit" disabled={pending} className="h-12 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60 sm:mb-6">
            {pending ? '…' : t('save')}
          </button>
        </form>
      ) : (
        <p className="mt-4 text-sm">
          {t('proOnly')}{' '}
          <Link href="/activate" className="font-semibold text-primary-ink underline">
            {t('goPro')}
          </Link>
        </p>
      )}
      {state.ok && <p className="mt-2 text-sm font-medium text-profit">{t('saved')}</p>}
    </section>
  );
}
