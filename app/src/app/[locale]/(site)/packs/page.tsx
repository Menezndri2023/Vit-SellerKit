import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PACKS, packLang, screenUrl } from '@/content/packs';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export async function generateMetadata({ params }: PageProps<'/[locale]/packs'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'packs' });
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/packs`]));
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: { canonical: `/${locale}/packs`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/packs` } },
    openGraph: { title: t('metaTitle'), description: t('metaDescription'), url: `/${locale}/packs` },
  };
}

export default async function PacksPage({ params }: PageProps<'/[locale]/packs'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('packs');
  const lang = packLang(locale);
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-20 pt-4 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t('title')}</h1>
        <p className="mt-4 text-lg text-muted">{t('subtitle')}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {PACKS.map((p) => {
          const tx = p.text[lang];
          return (
            <article key={p.slug} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface">
              <Image src={screenUrl(tx.screens[0].img, lang)} alt="" width={1200} height={675} sizes="(min-width: 768px) 560px, 100vw" className="border-b border-line" />
              <div className="flex flex-1 flex-col gap-4 p-6 sm:p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold">{tx.name}</h2>
                  <p className="tabular shrink-0 font-display text-2xl font-extrabold">${p.usd}</p>
                </div>
                <p className="text-muted">{tx.lead}</p>
                <ul className="flex flex-col gap-2 text-sm font-medium">
                  {tx.points.map((x) => (
                    <li key={x} className="flex gap-2">
                      <span aria-hidden className="text-primary-ink">✓</span>
                      {x}
                    </li>
                  ))}
                </ul>
                <Link href={`/packs/${p.slug}`} className="mt-auto grid min-h-12 place-items-center rounded-xl bg-primary px-6 py-3 text-center font-semibold text-on-primary hover:brightness-95">
                  {t('discover', { name: tx.name })}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-center text-muted">
        {t('notSure')}{' '}
        <Link href="/calculator" className="font-semibold text-primary-ink hover:underline">
          {t('tryCalculator')}
        </Link>
      </p>
    </div>
  );
}
