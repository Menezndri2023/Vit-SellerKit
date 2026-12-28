'use client';

import { useTranslations } from 'next-intl';
import type { CountryOption } from '@/lib/countries';
import type { Address } from '@/models/common';
import { Input, Select } from './fields';

type Props = {
  prefix: string;
  value?: Partial<Address>;
  errors?: Record<string, string>;
  country: string;
  countries: CountryOption[];
  onCountryChange?: (code: string) => void;
  /** `main`: what every invoice needs · `more`: second line and region · default: all */
  part?: 'main' | 'more';
  /** Street and city can stay empty (private clients) */
  loose?: boolean;
};

export default function AddressFields({ prefix, value, errors, country, countries, onCountryChange, part, loose }: Props) {
  const t = useTranslations('settings');
  const n = (field: string) => `${prefix}.${field}`;

  const line2 = <Input name={n('line2')} label={t('line2')} defaultValue={value?.line2} errors={errors} autoComplete="address-line2" maxLength={200} optional wrapperClass="sm:col-span-2" />;
  const region = <Input name={n('region')} label={t('region')} defaultValue={value?.region} errors={errors} autoComplete="address-level1" maxLength={100} optional wrapperClass={part ? 'sm:col-span-2' : undefined} />;
  if (part === 'more')
    return (
      <>
        {line2}
        {region}
      </>
    );

  return (
    <>
      <Input name={n('line1')} label={t('line1')} defaultValue={value?.line1} errors={errors} autoComplete="address-line1" maxLength={200} optional={loose} wrapperClass="sm:col-span-2" />
      {!part && line2}
      <Input name={n('postalCode')} label={t('postalCode')} defaultValue={value?.postalCode} errors={errors} autoComplete="postal-code" maxLength={20} optional />
      <Input name={n('city')} label={t('city')} defaultValue={value?.city} errors={errors} autoComplete="address-level2" maxLength={100} optional={loose} />
      {!part && region}
      <Select
        name={n('country')}
        label={t('country')}
        errors={errors}
        value={country}
        onChange={(e) => onCountryChange?.(e.target.value)}
        options={countries.map((c) => ({ value: c.code, label: c.name }))}
        wrapperClass={part ? 'sm:col-span-2' : undefined}
      />
    </>
  );
}
