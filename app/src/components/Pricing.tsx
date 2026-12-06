import { getLocale, getTranslations } from 'next-intl/server';
import type { Offer } from '@/lib/offer';
import { formatUsd } from '@/lib/pricing';
import PricingPlans, { type Plan } from './PricingPlans';

/** « $6.58 » / « 6,58 $ »: a yearly price brought back to a month. */
function perMonth(yearlyUsd: number, locale: string): string {
  const n = (yearlyUsd / 12).toFixed(2);
  return locale === 'en' ? `$${n}` : `${n.replace('.', ',')} $`;
}

/** Pricing cards for the visitor's price tier (lib/offer.ts): Free, Pro (yearly or monthly), Lifetime. */
export default async function Pricing({ offer }: { offer: Offer }) {
  const t = await getTranslations('pricing');
  const locale = await getLocale();
  const price = (usd: number) => formatUsd(usd, locale);
  // Reduced prices are presented as what they are: prices adapted to the visitor's country
  const countryName = offer.tier === 'reduced' && offer.country ? new Intl.DisplayNames([locale], { type: 'region' }).of(offer.country) : null;
  const link = (url: string | null) => ({ href: url ?? '/signup', external: Boolean(url) });

  const free: Plan = { name: t('freeName'), price: t('freePrice'), period: t('freePeriod'), features: [t('freeF1'), t('freeF2'), t('freeF3'), t('freeF4')], cta: t('freeCta'), href: '/signup', external: false };
  const monthly: Plan = { name: t('monthlyName'), price: price(offer.monthly.usd), period: t('monthlyPeriod'), features: [t('proF1'), t('proF2'), t('proF4'), t('proF3')], cta: t('monthlyCta'), ...link(offer.monthly.url) };
  // Annual offer: shown only when configured on Gumroad (product + URL) for this tier
  const annual: Plan | null = offer.annual?.url
    ? {
        name: t('annualName'),
        price: price(offer.annual.usd),
        period: t('annualPeriod'),
        note: t('perMonthEquiv', { price: perMonth(offer.annual.usd, locale) }),
        features: [t('annualF1'), t('proF2'), t('proF4'), t('proF3')],
        cta: t('annualCta'),
        ...link(offer.annual.url),
      }
    : null;
  const savings = offer.annual ? Math.round((1 - offer.annual.usd / (offer.monthly.usd * 12)) * 100) : 0;
  const lifetime: Plan = { name: t('lifetimeName'), price: price(offer.lifetime.usd), period: t('lifetimePeriod'), features: [t('lifetimeF1'), t('lifetimeF2'), t('proF2'), t('proF3')], cta: t('lifetimeCta'), ...link(offer.lifetime.url) };

  return (
    <section id="pricing" className="mx-auto w-full max-w-6xl scroll-mt-8 px-4 sm:px-6">
      <PricingPlans
        title={t('title')}
        subtitle={t('subtitle')}
        popular={t('popular')}
        labels={{ toggle: t('billingToggle'), monthly: t('billingMonthly'), annual: savings > 0 ? `${t('billingAnnual')} −${savings} %` : t('billingAnnual') }}
        free={free}
        monthly={monthly}
        annual={annual}
        lifetime={lifetime}
      />
      {countryName && <p className="mt-4 text-sm font-medium text-primary-ink">{t('regionalNote', { country: countryName })}</p>}
      <p className="mt-2 text-sm text-muted">{t('note')}</p>
    </section>
  );
}
