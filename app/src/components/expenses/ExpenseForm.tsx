'use client';

import { useActionState, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { deleteExpense, saveExpense } from '@/app/[locale]/app/expenses/actions';
import { Input, SaveBar, Section, Select, Textarea, keepValues } from '@/components/form/fields';
import { EXPENSE_CATEGORIES } from '@/lib/expense-categories';
import type { FormState } from '@/lib/forms';
import { CURRENCY_OPTIONS, toInput } from '@/lib/money';

export type ExpenseValues = { _id?: string; date?: string; label?: string; category?: string; amount?: number; currency?: string; notes?: string };

export default function ExpenseForm({ initial, defaults }: { initial: ExpenseValues; defaults: { currency: string; today: string; hasCostPrices: boolean } }) {
  const t = useTranslations('expenses');
  const tCommon = useTranslations('common');
  const te = useTranslations('errors');
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(saveExpense, {});
  const errors = state.errors;
  const [currency, setCurrency] = useState(initial.currency ?? defaults.currency);
  const [category, setCategory] = useState(initial.category ?? 'ads');

  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="id" value={initial._id ?? ''} />
      <input type="hidden" name="locale" value={locale} />
      {errors?._form && <p className="rounded-xl bg-loss/10 px-4 py-3 text-sm text-loss">{te('notFound')}</p>}

      <Section title={initial._id ? t('editTitle') : t('newTitle')}>
        <Input name="label" label={t('label')} placeholder={t('labelPlaceholder')} defaultValue={initial.label} errors={errors} maxLength={150} required wrapperClass="sm:col-span-2" />
        <Select
          name="category"
          label={t('category')}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          hint={category === 'stock' && defaults.hasCostPrices ? t('stockWarning') : undefined}
          options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) }))}
        />
        <Input name="date" type="date" label={t('date')} defaultValue={initial.date ?? defaults.today} errors={errors} required />
        <Input name="amount" label={t('amount')} hint={t('amountHint')} inputMode="decimal" defaultValue={initial.amount !== undefined ? toInput(initial.amount, initial.currency ?? currency, locale) : ''} errors={errors} required />
        <Select name="currency" label={t('currency')} value={currency} onChange={(e) => setCurrency(e.target.value)} errors={errors} options={Array.from(new Set([currency, ...CURRENCY_OPTIONS])).map((c) => ({ value: c, label: c }))} />
        <Textarea name="notes" label={t('notes')} defaultValue={initial.notes} errors={errors} maxLength={500} optional wrapperClass="sm:col-span-2" />
      </Section>

      <SaveBar
        pending={pending}
        hasErrors={Boolean(errors)}
        extra={
          initial._id ? (
            <button
              type="button"
              className="h-11 rounded-xl px-4 text-sm font-medium text-muted hover:bg-bg hover:text-loss"
              onClick={() => {
                if (confirm(tCommon('confirmDelete'))) void deleteExpense(initial._id!, locale);
              }}
            >
              {tCommon('delete')}
            </button>
          ) : (
            <button type="submit" name="again" value="1" disabled={pending} className="h-11 rounded-xl px-4 text-sm font-medium text-primary-ink hover:bg-bg">
              {t('saveAndAdd')}
            </button>
          )
        }
      />
    </form>
  );
}
