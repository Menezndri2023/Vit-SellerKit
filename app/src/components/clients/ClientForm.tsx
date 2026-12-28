'use client';

import { useActionState, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { deleteClient, saveClient } from '@/app/[locale]/app/clients/actions';
import AddressFields from '@/components/form/AddressFields';
import { Checkbox, Input, MoreFields, SaveBar, Section, Select, Textarea, keepValues } from '@/components/form/fields';
import { DOC_LOCALES } from '@/lib/catalog';
import { countryRules, requiredBuyerId, type CountryOption } from '@/lib/countries';
import type { FormState } from '@/lib/forms';
import { CURRENCY_OPTIONS } from '@/lib/money';

type Address = { line1?: string; line2?: string; postalCode?: string; city?: string; region?: string; country?: string };

export type ClientValues = {
  _id?: string;
  kind?: 'business' | 'individual';
  name?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: Address;
  deliveryAddress?: Address;
  ids?: { scheme: string; value: string }[];
  preferredDocLocale?: string;
  preferredCurrency?: string;
  notes?: string;
};

/** `returnTo`: document being written when « New client » was clicked (type of a new one, or draft id). */
export default function ClientForm({ initial, sellerCountry, defaultCountry, countries, returnTo }: { initial: ClientValues; sellerCountry?: string; defaultCountry: string; countries: CountryOption[]; returnTo?: string }) {
  const t = useTranslations('clients');
  const tc = useTranslations('catalog');
  const tCommon = useTranslations('common');
  const te = useTranslations('errors');
  const locale = useLocale();
  const lang = locale === 'fr' ? 'fr' : 'en';
  const [state, action, pending] = useActionState<FormState, FormData>(saveClient, {});
  const errors = state.errors;
  const [kind, setKind] = useState(initial.kind ?? 'business');
  const [country, setCountry] = useState(initial.address?.country ?? defaultCountry);
  const [deliveryCountry, setDeliveryCountry] = useState(initial.deliveryAddress?.country ?? country);
  const [hasDelivery, setHasDelivery] = useState(Boolean(initial.deliveryAddress));
  const schemes = countryRules(country).idSchemes.filter((s) => s.buyer);
  const idValue = (scheme: string) => initial.ids?.find((i) => i.scheme === scheme)?.value ?? '';

  // Open when it already holds something, or when a folded field has to be corrected
  const hasMore =
    Boolean(initial.contactName || initial.phone || initial.address?.line2 || initial.address?.region || initial.preferredDocLocale || initial.preferredCurrency || initial.notes || initial.deliveryAddress) ||
    Object.keys(errors ?? {}).some((k) => /^(contactName|phone|address\.(line2|region)|preferred|notes|deliveryAddress)/.test(k));

  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="id" value={initial._id ?? ''} />
      <input type="hidden" name="locale" value={locale} />
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      {errors?._form && <p className="rounded-xl bg-loss/10 px-4 py-3 text-sm text-loss">{te("notFound")}</p>}

      <Section title={t('who')}>
        <div className="flex gap-2 sm:col-span-2" role="radiogroup" aria-label={t('kind')}>
          <input type="hidden" name="kind" value={kind} />
          {(['business', 'individual'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`h-11 flex-1 rounded-xl border px-4 text-sm font-semibold sm:flex-none sm:px-6 ${kind === k ? 'border-ink bg-ink text-bg' : 'border-line text-muted hover:bg-bg'}`}
            >
              {tc(`clientKinds.${k}`)}
            </button>
          ))}
        </div>
        <Input name="name" label={kind === 'business' ? t('nameBusiness') : t('nameIndividual')} defaultValue={initial.name} errors={errors} maxLength={150} required />
        <Input name="email" type="email" label={t('email')} defaultValue={initial.email} errors={errors} optional />
        <AddressFields part="main" loose={kind === 'individual'} prefix="address" value={initial.address} errors={errors} country={country} countries={countries} onCountryChange={setCountry} />
        {kind === 'business' &&
          schemes.map((s) => (
            <Input key={`${country}-${s.scheme}`} name={`ids.${s.scheme}`} label={s.label[lang]} placeholder={s.placeholder} defaultValue={idValue(s.scheme)} errors={errors} maxLength={40} optional tag={requiredBuyerId(sellerCountry ?? undefined, country) === s.scheme ? t('idRequired') : undefined} />
          ))}
        {kind === 'business' && country === 'FR' && <p className="text-xs text-muted sm:col-span-2">{t('idsHint')}</p>}
      </Section>

      <MoreFields title={t('more')} hint={t('moreHint')} open={hasMore}>
        {kind === 'business' && <Input name="contactName" label={t('contactName')} defaultValue={initial.contactName} errors={errors} maxLength={150} optional />}
        <Input name="phone" type="tel" label={t('phone')} defaultValue={initial.phone} errors={errors} maxLength={40} optional />
        <AddressFields part="more" prefix="address" value={initial.address} errors={errors} country={country} countries={countries} />
        <Select
          name="preferredDocLocale"
          label={t('docLocale')}
          defaultValue={initial.preferredDocLocale ?? ''}
          options={[{ value: '', label: t('default') }, ...DOC_LOCALES.map((l) => ({ value: l, label: tc(`docLocales.${l}`) }))]}
        />
        <Select name="preferredCurrency" label={t('currency')} defaultValue={initial.preferredCurrency ?? ''} errors={errors} options={[{ value: '', label: t('default') }, ...CURRENCY_OPTIONS.map((c) => ({ value: c, label: c }))]} />
        <Textarea name="notes" label={t('notes')} hint={t('notesHint')} defaultValue={initial.notes} errors={errors} maxLength={2000} optional wrapperClass="sm:col-span-2" />
        <div className="sm:col-span-2">
          <Checkbox name="hasDeliveryAddress" label={t('delivery')} checked={hasDelivery} onChange={(e) => setHasDelivery(e.target.checked)} />
        </div>
        {hasDelivery && <AddressFields prefix="deliveryAddress" value={initial.deliveryAddress} errors={errors} country={deliveryCountry} countries={countries} onCountryChange={setDeliveryCountry} />}
      </MoreFields>

      <SaveBar
        pending={pending}
        hasErrors={Boolean(errors)}
        extra={
          initial._id ? (
            <button
              type="button"
              className="h-11 rounded-xl px-4 text-sm font-medium text-muted hover:bg-bg hover:text-loss"
              onClick={() => {
                if (confirm(tCommon('confirmDelete'))) void deleteClient(initial._id!, locale);
              }}
            >
              {tCommon('delete')}
            </button>
          ) : null
        }
      />
    </form>
  );
}
