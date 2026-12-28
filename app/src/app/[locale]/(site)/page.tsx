import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import Calculator from '@/components/Calculator';
import Faq from '@/components/Faq';
import { HeroPreview, PillarVisual } from '@/components/home/Visuals';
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
  const h = await getTranslations('home');
  const initial = parseState(await searchParams, locale);
  const reviews = await approvedReviews({ limit: 3 });
  const tMeta = await getTranslations('meta');
  const offer = await currentOffer();
  const regionNames = new Intl.DisplayNames([locale], { type: 'region' });
  // Regional-indicator emoji flags, from the ISO code
  const flag = (code: string) => String.fromCodePoint(...[...code].map((ch) => 0x1f1a5 + ch.charCodeAt(0)));
  const countries = SUPPORTED_COUNTRIES.map((code) => ({ code, flag: flag(code), name: regionNames.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, locale));
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const jsonLd = homeJsonLd({ site, locale, description: tMeta('description'), publisherUrl: publisherUrl(), offer });

  const trust = ['t1', 't2', 't3', 't4', 't5'] as const;
  const pillars = [1, 2, 3, 4] as const;

  return (
    <div className="flex flex-col gap-20 pb-28 lg:pb-16 sm:gap-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <div>
        {/* Always dark, whatever the colour scheme: the marketing look of Margokit */}
        <section className="bg-slate-900 text-white">
          <div className="mx-auto grid w-full max-w-6xl items-end gap-12 px-4 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1fr_1.05fr]">
            <div className="flex flex-col gap-6 pb-4 lg:pb-20">
              <p className="self-start rounded-full border border-lime-900 px-3 py-1.5 text-xs font-semibold text-lime-200 sm:text-sm">{h('badge')}</p>
              <h1 className="font-display text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
                {h('title1')} <span className="text-primary">{h('title2')}</span>
              </h1>
              <p className="max-w-xl text-lg text-slate-300">{h('subtitle')}</p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href="/signup" className="grid h-13 text-center leading-tight sm:whitespace-nowrap place-items-center rounded-xl bg-primary px-4 sm:px-6 text-base font-bold text-on-primary hover:brightness-95">
                  {h('ctaSignup')}
                </Link>
                <Link href="/invoice-generator" className="grid h-13 text-center leading-tight sm:whitespace-nowrap place-items-center rounded-xl border border-slate-600 px-4 sm:px-6 text-base font-semibold hover:bg-white/5">
                  {h('ctaGenerator')}
                </Link>
              </div>
              <p className="text-sm text-slate-400">{h('ctaNote')}</p>
            </div>
            <HeroPreview />
          </div>
        </section>
        <div className="border-b border-line px-4 py-5 sm:px-6">
          <ul className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-10 gap-y-2 text-sm font-medium text-muted">
            {trust.map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full bg-primary-ink" />
                {h(`trust.${k}`, { count: countries.length })}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{h('pillarsTitle')}</h2>
          <p className="mt-3 text-lg text-muted">{h('pillarsSubtitle')}</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {pillars.map((n) => (
            <div key={n} className={`flex flex-col rounded-3xl p-6 sm:p-8 ${n === 4 ? 'bg-slate-900 text-white' : 'border border-line bg-bg'}`}>
              <p className={`text-sm font-bold ${n === 4 ? 'text-primary' : 'text-primary-ink'}`}>{h(`p${n}Kicker`)}</p>
              <h3 className="mt-2 font-display text-2xl font-bold">{h(`p${n}Title`)}</h3>
              <p className={`mt-2 ${n === 4 ? 'text-slate-300' : 'text-muted'}`}>{h(`p${n}Text`)}</p>
              <div className="mt-auto">
                <PillarVisual n={n} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="calculator" className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 sm:px-6">
        <h2 className="font-display text-3xl font-bold">{t('calcTitle')}</h2>
        <p className="mb-6 mt-2 text-muted">{t('calcSubtitle')}</p>
        <Calculator initial={initial} />
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 rounded-3xl bg-primary-soft p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold">{h('freeTitle')}</h2>
            <p className="mt-3 text-lg text-muted">{h('freeText')}</p>
            <Link href="/invoice-generator" className="mt-6 inline-grid h-12 place-items-center rounded-xl bg-ink px-6 font-semibold text-bg hover:opacity-90">
              {h('freeCta')}
            </Link>
          </div>
          <div>
            <ul className="flex flex-wrap gap-2">
              {countries.map((c) => (
                <li key={c.code} className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm">
                  <span aria-hidden>{c.flag}</span>
                  {c.name}
                </li>
              ))}
            </ul>
            <Link href="/guides" locale={locale === 'en' ? 'en' : 'fr'} className="mt-4 inline-block font-semibold text-primary-ink underline">
              {t('countriesLink')}
            </Link>
          </div>
        </div>
      </section>

      <Pricing offer={offer} />

      <SheetsCta />

      {/* Social proof only once there is some: an empty block hurts more than it helps */}
      {reviews.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-3xl font-bold">{t('testimonialsTitle')}</h2>
            <Link href="/reviews" className="text-sm font-medium text-primary-ink hover:underline">
              {t('reviewsAll')}
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} locale={locale} showKit />
            ))}
          </div>
        </section>
      )}

      <Faq />

      <section className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <SubscribeForm />
      </section>

      <section className="bg-slate-900 px-4 py-16 text-white sm:px-6 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <h2 className="max-w-xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{h('finalTitle')}</h2>
          <Link href="/signup" className="grid h-13 shrink-0 place-items-center rounded-xl bg-primary px-7 text-base font-bold text-on-primary hover:brightness-95">
            {h('finalCta')}
          </Link>
        </div>
      </section>

      <WhatsAppButton href={links.whatsapp()} label={t('whatsapp')} />
    </div>
  );
}
