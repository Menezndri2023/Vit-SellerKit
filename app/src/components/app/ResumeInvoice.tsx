'use client';

import { useEffect, useState, useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { importFreeInvoice } from '@/app/[locale]/app/documents/import-actions';
import { FREE_INVOICE_KEY, savedFreeInvoice } from '@/lib/documents/free-invoice-import';

/** Dashboard, before the first invoice: continue the one written in the free generator (this browser only). */
export default function ResumeInvoice() {
  const t = useTranslations('app');
  const locale = useLocale();
  const [saved, setSaved] = useState<Record<string, unknown> | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    try {
      const all = JSON.parse(localStorage.getItem(FREE_INVOICE_KEY) ?? 'null');
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, read after hydration
      if (all?.last && savedFreeInvoice.safeParse(all.last).success) setSaved(all.last);
    } catch {}
  }, []);

  if (!saved) return null;

  /** Forgets the client and the lines; the seller's own details stay for the generator. */
  const forget = () => {
    try {
      const all = JSON.parse(localStorage.getItem(FREE_INVOICE_KEY) ?? '{}');
      delete all.last;
      localStorage.setItem(FREE_INVOICE_KEY, JSON.stringify(all));
    } catch {}
  };
  const client = (saved.buyer as { name?: string }).name;

  return (
    <section aria-labelledby="resume-title" className="rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
      <h2 id="resume-title" className="font-display text-xl font-bold">
        {client ? t('resumeTitle', { client }) : t('resumeTitleNoName')}
      </h2>
      <p className="mt-1 max-w-xl text-sm text-slate-300">{failed ? t('resumeError') : t('resumeText')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {!failed && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await importFreeInvoice(saved, locale).then(
                  (r) => r,
                  (e) => {
                    // A redirect ends the action: the invoice is in the account
                    forget();
                    throw e;
                  },
                );
                if (res?.error) setFailed(true);
                else forget();
              })
            }
            className="h-11 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60"
          >
            {pending ? '…' : t('resumeCta')}
          </button>
        )}
        <button type="button" disabled={pending} onClick={() => (forget(), setSaved(null))} className="h-11 rounded-xl px-4 font-medium text-slate-300 hover:bg-white/10">
          {t('resumeDismiss')}
        </button>
      </div>
    </section>
  );
}
