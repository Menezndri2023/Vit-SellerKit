import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import FreeInvoiceGenerator from '@/components/FreeInvoiceGenerator';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { countryOptions } from '@/lib/countries';
import { fmtLocale } from '@/lib/intl';
import { visitorCountry } from '@/lib/offer';

export async function generateMetadata({ params }: PageProps<'/[locale]/invoice-generator'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'freeInvoice' });
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/invoice-generator`]));
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: { canonical: `/${locale}/invoice-generator`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/invoice-generator` } },
    openGraph: { title: t('metaTitle'), description: t('metaDescription'), url: `/${locale}/invoice-generator` },
  };
}

const FALLBACK_COUNTRY: Record<string, string> = { fr: 'FR', en: 'US', ar: 'MA' };

/** Free invoice and quote generator: no account, nothing stored, PDF in English, French or Spanish. */
export default async function InvoiceGeneratorPage({ params, searchParams }: PageProps<'/[locale]/invoice-generator'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('freeInvoice');
  const known = (c: unknown): c is string => typeof c === 'string' && countryOptions('en').some((o) => o.code === c);
  // ?country=XX (links from the country guides), else the visitor's country, else the locale's
  const asked = (await searchParams).country;
  const visitor = await visitorCountry();
  const country = known(asked) ? asked : known(visitor) ? visitor : (FALLBACK_COUNTRY[locale] ?? 'US');
  const faq = ['q1', 'q2', 'q3', 'q4'] as const;
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((k) => ({ '@type': 'Question', name: t(`faq.${k}`), acceptedAnswer: { '@type': 'Answer', text: t(`faq.${k.replace('q', 'a') as 'a1'}`) } })),
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-28 pt-4 sm:px-6 lg:pb-12">
      <section className="max-w-3xl">
        <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t('title')}</h1>
        <p className="mt-4 text-lg text-muted">{t('subtitle')}</p>
      </section>

      <FreeInvoiceGenerator country={country} countries={countryOptions(fmtLocale(locale))} />

      <section className="rounded-2xl bg-ink p-6 text-bg sm:p-8">
        <h2 className="font-display text-2xl font-bold">{t('upsellTitle')}</h2>
        <ul className="mt-4 grid gap-2 opacity-90 sm:grid-cols-2">
          {(['u1', 'u2', 'u3', 'u4'] as const).map((k) => (
            <li key={k}>✓ {t(k)}</li>
          ))}
        </ul>
        <Link href="/signup" className="mt-6 inline-grid h-12 place-items-center rounded-xl bg-primary px-6 font-semibold text-on-primary hover:brightness-95">
          {t('upsellCta')}
        </Link>
      </section>

      <section className="max-w-3xl">
        <h2 className="font-display text-2xl font-bold">{t('faqTitle')}</h2>
        <dl className="mt-4 flex flex-col gap-5">
          {faq.map((k) => (
            <div key={k}>
              <dt className="font-semibold">{t(`faq.${k}`)}</dt>
              <dd className="mt-1 text-muted">{t(`faq.${k.replace('q', 'a') as 'a1'}`)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
    </div>
  );
}
