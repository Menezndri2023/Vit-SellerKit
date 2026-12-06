import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import Calculator from '@/components/Calculator';
import Faq from '@/components/Faq';
import Pricing from '@/components/Pricing';
import SheetsCta from '@/components/SheetsCta';
import SubscribeForm from '@/components/SubscribeForm';
import WhatsAppButton from '@/components/WhatsAppButton';
import ReviewCard from '@/components/reviews/ReviewCard';
import { parseState } from '@/lib/calculator-state';
import { links } from '@/lib/links';
import { currentOffer } from '@/lib/offer';
import { SUPPORTED_COUNTRIES } from '@/lib/countries';
import { approvedReviews } from '@/lib/reviews';
import { publisherUrl } from '@/lib/brand';
import { homeJsonLd, jsonLdString } from '@/lib/structured-data';

export default async function Home({ params, searchParams }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('landing');
  const initial = parseState(await searchParams, locale);
  const reviews = await approvedReviews({ limit: 3 });
  const features = [1, 2, 3, 4] as const;
  const tMeta = await getTranslations('meta');
  const offer = await currentOffer();
  const regionNames = new Intl.DisplayNames([locale], { type: 'region' });
  // Regional-indicator emoji flags, from the ISO code
  const flag = (code: string) => String.fromCodePoint(...[...code].map((ch) => 0x1f1a5 + ch.charCodeAt(0)));
  const countries = SUPPORTED_COUNTRIES.map((code) => ({ code, flag: flag(code), name: regionNames.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, locale));
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const jsonLd = homeJsonLd({ site, locale, description: tMeta('description'), publisherUrl: publisherUrl(), offer });

  return (
    <div className="flex flex-col gap-20 pb-28 lg:pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <section className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
        <h1 className="max-w-4xl font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">{t('title')}</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">{t('subtitle')}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/signup" className="grid h-12 place-items-center rounded-xl bg-primary px-6 font-semibold text-on-primary hover:brightness-95">
            {t('ctaSignup')}
          </Link>
          <a href="#calculator" className="grid h-12 place-items-center rounded-xl border border-line bg-surface px-6 font-semibold hover:bg-bg">
            {t('ctaCalc')}
          </a>
        </div>
        <Link href="/invoice-generator" className="mt-4 inline-block text-sm font-medium text-primary-ink hover:underline">
          {t('ctaFreeInvoice')}
        </Link>
      </section>

      <section id="calculator" className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 sm:px-6">
        <h2 className="font-display text-3xl font-bold">{t('calcTitle')}</h2>
        <p className="mb-6 mt-2 text-muted">{t('calcSubtitle')}</p>
        <Calculator initial={initial} />
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <h2 className="font-display text-3xl font-bold">{t('proTitle')}</h2>
        <p className="mt-2 text-muted">{t('proSubtitle')}</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {features.map((n) => (
            <div key={n} className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="font-display text-lg font-bold">{t(`features.f${n}Title`)}</h3>
              <p className="mt-2 text-muted">{t(`features.f${n}Text`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl border border-line bg-primary-soft p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-bold">{t('countriesTitle')}</h2>
              <p className="mt-1 max-w-2xl text-muted">{t('countriesText', { count: countries.length })}</p>
            </div>
            <Link href="/guides" locale={locale === 'en' ? 'en' : 'fr'} className="shrink-0 font-semibold text-primary-ink underline">
              {t('countriesLink')}
            </Link>
          </div>
          <ul className="mt-5 flex flex-wrap gap-2">
            {countries.map((c) => (
              <li key={c.code} className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm">
                <span aria-hidden>{c.flag}</span>
                {c.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Pricing offer={offer} />

      <SheetsCta />

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-3xl font-bold">{t('testimonialsTitle')}</h2>
          <Link href="/reviews" className="text-sm font-medium text-primary-ink hover:underline">
            {reviews.length ? t('reviewsAll') : t('reviewsFirst')}
          </Link>
        </div>
        {reviews.length > 0 ? (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} locale={locale} showKit />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-muted">{t('reviewsEmpty')}</p>
        )}
      </section>

      <Faq />

      <section className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <SubscribeForm />
      </section>

      <WhatsAppButton href={links.whatsapp()} label={t('whatsapp')} />
    </div>
  );
}
