import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ReviewCard from '@/components/reviews/ReviewCard';
import { findPack, packLang, screenUrl } from '@/content/packs';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { links } from '@/lib/links';
import { approvedReviews } from '@/lib/reviews';
import { jsonLdString } from '@/lib/structured-data';

export async function generateMetadata({ params }: PageProps<'/[locale]/packs/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const pack = findPack(slug);
  if (!pack) return {};
  const tx = pack.text[packLang(locale)];
  const path = `/packs/${pack.slug}`;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`]));
  return {
    title: `${tx.name} : ${tx.title} — Margokit`,
    description: tx.description,
    alternates: { canonical: `/${locale}${path}`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}${path}` } },
    openGraph: { title: tx.title, description: tx.description, url: `/${locale}${path}` },
  };
}

export default async function PackPage({ params }: PageProps<'/[locale]/packs/[slug]'>) {
  const { locale, slug } = await params;
  const pack = findPack(slug);
  if (!pack) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('packs');
  const lang = packLang(locale);
  const tx = pack.text[lang];
  const buy = pack.slug === 'tracker' ? links.tracker() : links.pack();
  const whatsapp = links.whatsapp();
  const reviews = await approvedReviews({ kit: pack.kit, limit: 3 });
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `Margokit — ${tx.name}`,
    description: tx.description,
    image: `${site}${screenUrl(tx.screens[0].img, lang)}`,
    brand: { '@type': 'Brand', name: 'Margokit' },
    offers: { '@type': 'Offer', price: String(pack.usd), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: `${site}/${locale}/packs/${pack.slug}` },
  };

  const cta = (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {buy && (
        <a href={buy} target="_blank" rel="noopener" className="grid h-13 place-items-center rounded-xl bg-primary px-7 text-base font-bold text-on-primary hover:brightness-95">
          {t('buy', { price: `$${pack.usd}` })}
        </a>
      )}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener" className="grid h-13 place-items-center rounded-xl border border-slate-600 px-6 text-base font-semibold hover:bg-white/5">
          {t('payLocal')}
        </a>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-16 pb-20 sm:gap-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <section className="bg-slate-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          <div className="flex flex-col gap-5">
            <p className="text-sm font-semibold text-lime-200">
              <Link href="/packs" className="hover:underline">
                {t('breadcrumb')}
              </Link>{' '}
              · {tx.name}
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl">{tx.title}</h1>
            <p className="text-lg text-slate-300">{tx.lead}</p>
            {cta}
            <p className="text-sm text-slate-400">{t('reassure')}</p>
          </div>
          <Image src={screenUrl(tx.screens[0].img, lang)} alt={tx.screens[0].title} width={1200} height={675} preload sizes="(min-width: 1024px) 600px, 100vw" className="rounded-2xl shadow-2xl" />
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 sm:px-6">
        {/* The first screen is already shown at the top */}
        {tx.screens.slice(1).map((s, i) => (
          <div key={s.img} className={`grid items-center gap-6 lg:gap-12 ${i % 2 ? 'lg:grid-cols-[1.6fr_1fr]' : 'lg:grid-cols-[1fr_1.6fr]'}`}>
            <div className={i % 2 ? 'lg:order-2' : ''}>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">{s.title}</h2>
              <p className="mt-3 text-lg text-muted">{s.text}</p>
            </div>
            <Image src={screenUrl(s.img, lang)} alt={s.title} width={1200} height={675} sizes="(min-width: 1024px) 680px, 100vw" className="rounded-2xl border border-line" />
          </div>
        ))}
        <p className="text-center text-sm text-muted">{t('sample')}</p>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
        <div className="rounded-3xl bg-primary-soft p-6 sm:p-10">
          <h2 className="font-display text-2xl font-bold">{t('included')}</h2>
          <ul className="mt-5 flex flex-col gap-3">
            {tx.included.map((x) => (
              <li key={x} className="flex gap-3">
                <span aria-hidden className="font-bold text-primary-ink">✓</span>
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10">
          <h2 className="font-display text-2xl font-bold">{t('how')}</h2>
          <ol className="mt-5 flex flex-col gap-4">
            {(['how1', 'how2', 'how3'] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary">{i + 1}</span>
                <span className="pt-0.5">{t(k)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('reviews')}</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} locale={locale} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('faq')}</h2>
        <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
          {tx.faq.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="text-xl text-muted transition group-open:rotate-90 rtl:-scale-x-100">›</span>
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 px-4 py-14 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-3xl font-extrabold">{tx.name}</h2>
            <p className="mt-2 text-slate-300">{t('final', { tabs: pack.tabs })}</p>
          </div>
          {cta}
        </div>
      </section>
    </div>
  );
}
