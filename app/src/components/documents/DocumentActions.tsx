'use client';

import { useState, useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
  convertToInvoice,
  createCreditNote,
  deleteDraft,
  duplicateDocument,
  issueDocument,
  markSent,
  setQuoteOutcome,
  type IssueResult,
} from '@/app/[locale]/app/documents/actions';

const primary = 'h-11 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:brightness-95 disabled:opacity-60';
const secondary = 'h-11 rounded-xl border border-line bg-surface px-4 font-medium hover:bg-bg disabled:opacity-60';

/** Where each blocking point is fixed: Settings (right tab), the client's page, or the form below. */
function fixHref(code: string, docId: string, clientId?: string): string | null {
  if (code === 'latePenalty') return `/app/settings?tab=payment&doc=${docId}`;
  if (code === 'noProfile' || code.startsWith('seller') || code === 'noVatRegime') return `/app/settings?tab=business&doc=${docId}`;
  if (code.startsWith('buyer') && clientId) return `/app/clients/${clientId}?for=${docId}`;
  return null;
}

type Props = { id: string; type: string; status: string; typeLabel: string; clientId?: string };

export default function DocumentActions({ id, type, status, typeLabel, clientId }: Props) {
  const t = useTranslations('documents.view');
  const tc = useTranslations('documents.compliance');
  const te = useTranslations('errors');
  const locale = useLocale();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<IssueResult | null>(null);
  const run = (fn: () => Promise<unknown>) => start(async () => void (await fn()));
  const payable = type === 'invoice' || type === 'deposit_invoice';

  const errors = result?.issues?.filter((i) => i.severity === 'error') ?? [];
  const warnings = result?.issues?.filter((i) => i.severity === 'warning') ?? [];

  const issueList = (list: NonNullable<IssueResult['issues']>, tone: string) => (
    <ul className={`mt-2 flex flex-col gap-2 text-sm ${tone}`}>
      {list.map((i) => {
        const href = fixHref(i.code, id, clientId);
        return (
          <li key={i.code} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span>{tc(i.code as 'noLines')}</span>
            {href && (
              <Link href={href} className="font-semibold underline underline-offset-2">
                {t('fix')}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {status === 'draft' && (
          <>
            <button
              type="button"
              disabled={pending}
              className={primary}
              onClick={() => {
                if (!confirm(t('issueConfirm'))) return;
                start(async () => setResult(await issueDocument(id, locale)));
              }}
            >
              {t('issue', { type: typeLabel.toLowerCase() })}
            </button>
            <button type="button" disabled={pending} className={secondary} onClick={() => confirm(t('deleteDraft') + ' ?') && run(() => deleteDraft(id, locale))}>
              {t('deleteDraft')}
            </button>
          </>
        )}
        {status === 'issued' && (
          <button type="button" disabled={pending} className={primary} onClick={() => run(() => markSent(id))}>
            {t('markSent')}
          </button>
        )}
        {type === 'quote' && ['issued', 'sent', 'declined'].includes(status) && (
          <button type="button" disabled={pending} className={secondary} onClick={() => run(() => setQuoteOutcome(id, 'accepted'))}>
            {t('accept')}
          </button>
        )}
        {type === 'quote' && ['issued', 'sent', 'accepted'].includes(status) && (
          <button type="button" disabled={pending} className={secondary} onClick={() => run(() => setQuoteOutcome(id, 'declined'))}>
            {t('decline')}
          </button>
        )}
        {type === 'quote' && status !== 'declined' && (
          <button type="button" disabled={pending} className={status === 'draft' ? secondary : primary} onClick={() => run(() => convertToInvoice(id, locale))}>
            {t('convert')}
          </button>
        )}
        {payable && ['issued', 'sent', 'paid'].includes(status) && (
          <button type="button" disabled={pending} className={secondary} onClick={() => run(() => createCreditNote(id, locale))}>
            {t('creditNote')}
          </button>
        )}
        <button type="button" disabled={pending} className={secondary} onClick={() => run(() => duplicateDocument(id, locale))}>
          {t('duplicate')}
        </button>
      </div>
      {status === 'draft' && <p className="text-xs text-muted">{t('issueHint')}</p>}

      {result?.error && <p className="rounded-xl bg-loss/10 px-4 py-3 text-sm text-loss">{te.has(result.error as 'locked') ? te(result.error as 'locked') : te('generic')}</p>}
      {errors.length > 0 && (
        <div role="alert" className="rounded-xl border border-loss/30 bg-loss/10 p-4">
          <p className="font-semibold text-loss">{t('checksTitle')}</p>
          {issueList(errors, 'text-loss')}
        </div>
      )}
      {warnings.length > 0 && (
        <div className="rounded-xl border border-warn/30 bg-warn/10 p-4">
          <p className="font-semibold text-warn">{t('warningsTitle')}</p>
          {issueList(warnings, 'text-warn')}
          {result?.confirm && status === 'draft' && <p className="mt-3 text-sm">{t('issueAnywayHint')}</p>}
          {result?.confirm && status === 'draft' && (
            <button type="button" disabled={pending} className={`${secondary} mt-3`} onClick={() => start(async () => setResult(await issueDocument(id, locale, true)))}>
              {t('issueAnyway')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
