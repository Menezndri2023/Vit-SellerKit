'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { sendNewsletterAction, type NewsletterState } from '@/app/[locale]/admin/actions';

type Preset = {
  key: string;
  label: string;
  lang: 'fr' | 'en' | 'ar';
  date: string;
  subject: string;
  preview: string;
  body: string;
  buttonLabel: string;
  buttonUrl: string;
  note?: string;
  sent: number;
  left: number;
};

const control = 'w-full rounded-xl border border-line bg-surface px-3 text-base outline-none focus:border-primary-ink';

/** Pick a ready-made mailing (or write one), send a test to yourself, then send for real. */
export default function NewsletterForm({ presets, signature, adminEmail }: { presets: Preset[]; signature: string; adminEmail: string }) {
  const t = useTranslations('admin.newsletter');
  const [index, setIndex] = useState(0);
  const [state, action, pending] = useActionState<NewsletterState, FormData>(sendNewsletterAction, {});
  const p = presets[index];

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold">{t('compose')}</h2>
      <label className="mt-4 flex flex-col gap-1 text-xs font-medium text-muted">
        {t('preset')}
        <select value={index} onChange={(e) => setIndex(Number(e.target.value))} className={`${control} h-11`}>
          {presets.map((x, i) => (
            <option key={x.key} value={i}>
              {x.label} · {x.date} · {t('progress', { sent: x.sent, left: x.left })}
            </option>
          ))}
        </select>
      </label>
      {p.note && <p className="mt-3 rounded-xl bg-primary-soft px-4 py-3 text-sm">{p.note}</p>}

      {/* key: the fields start again from the chosen preset */}
      <form key={p.key} action={action} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="key" value={p.key} />
        <input type="hidden" name="lang" value={p.lang} />
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          {t('audience')}
          <select name="audience" defaultValue={p.lang} className={`${control} h-11`}>
            <option value="fr">{t('audienceFr')}</option>
            <option value="en">{t('audienceEn')}</option>
            <option value="ar">{t('audienceAr')}</option>
            <option value="all">{t('audienceAll')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          {t('subject')}
          <input name="subject" defaultValue={p.subject} required maxLength={150} className={`${control} h-11`} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          {t('previewText')}
          <input name="preview" defaultValue={p.preview} maxLength={200} className={`${control} h-11`} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          {t('body')}
          <textarea name="body" defaultValue={p.body} required rows={16} className={`${control} py-3 font-mono text-sm`} />
          <span className="font-normal">{t('bodyHint')}</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            {t('buttonLabel')}
            <input name="buttonLabel" defaultValue={p.buttonLabel} required maxLength={60} className={`${control} h-11`} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            {t('buttonUrl')}
            <input name="buttonUrl" type="url" defaultValue={p.buttonUrl} required className={`${control} h-11`} />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          {t('signature')}
          <textarea name="signature" defaultValue={signature} rows={2} className={`${control} py-3 text-sm`} />
        </label>

        <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <button type="submit" name="mode" value="test" disabled={pending} className="h-11 rounded-xl border border-line px-4 font-semibold hover:bg-bg disabled:opacity-60">
            {t('sendTest', { email: adminEmail })}
          </button>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            {t('confirmLabel')}
            <input name="confirm" autoComplete="off" placeholder="ENVOYER" className={`${control} h-11 w-40`} />
          </label>
          <button type="submit" name="mode" value="send" disabled={pending} className="h-11 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60">
            {pending ? t('sending') : t('send', { count: p.left })}
          </button>
        </div>
      </form>

      <div role="status" className="mt-4 text-sm">
        {state.ok === 'test' && <p className="rounded-xl bg-primary-soft px-4 py-3">{t('testDone', { email: adminEmail })}</p>}
        {state.ok === 'send' && <p className="rounded-xl bg-primary-soft px-4 py-3">{t('sendDone', { sent: state.sent ?? 0, left: state.left ?? 0 })}</p>}
        {state.error && (
          <p className="rounded-xl bg-loss/10 px-4 py-3 text-loss">
            {t(`error.${state.error}`)}
            {state.detail ? ` (${state.detail})` : ''}
          </p>
        )}
      </div>
    </section>
  );
}
