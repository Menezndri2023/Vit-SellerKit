import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { PUBLISHER_NAME, publisherUrl } from '@/lib/brand';
import { links } from '@/lib/links';

export async function generateMetadata({ params }: PageProps<'/[locale]/about'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/about`]));
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: { canonical: `/${locale}/about`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/about` } },
  };
}

/** Who makes Margokit, why, and how customer data is protected (every claim matches the code and the privacy policy). */
export default async function AboutPage({ params }: PageProps<'/[locale]/about'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('about');
  const security = ['s1', 's2', 's3', 's4', 's5', 's6'] as const;
  const email = process.env.CONTACT_EMAIL?.trim() || null;
  const whatsapp = links.whatsapp();
  const publisher = publisherUrl();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-12 px-4 pb-28 pt-4 sm:px-6 lg:pb-12">
      <section>
        <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t('title')}</h1>
        <p className="mt-4 text-lg text-muted">{t('intro')}</p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">{t('whyTitle')}</h2>
        <p className="mt-3 text-muted">{t('whyText')}</p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">{t('whoTitle')}</h2>
        <p className="mt-3 text-muted">
          {t('whoText', { publisher: PUBLISHER_NAME })}{' '}
          {publisher && (
            <a href={publisher} target="_blank" rel="noopener" className="font-medium text-primary-ink underline">
              {t('whoLink')}
            </a>
          )}
        </p>
      </section>

      <section id="security" className="scroll-mt-8">
        <h2 className="font-display text-2xl font-bold">{t('securityTitle')}</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {security.map((k) => (
            <li key={k} className="rounded-xl border border-line bg-surface p-4">
              {t(k)}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          {t.rich('securityMore', {
            privacy: (chunks) => (
              <Link href="/legal/privacy" className="font-medium text-primary-ink underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">{t('contactTitle')}</h2>
        <p className="mt-3 text-muted">{t('contactText')}</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          {email && (
            <a href={`mailto:${email}`} className="grid h-12 place-items-center rounded-xl bg-primary px-6 font-semibold text-on-primary hover:brightness-95">
              {email}
            </a>
          )}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener" className="grid h-12 place-items-center rounded-xl border border-line bg-surface px-6 font-semibold hover:bg-bg">
              WhatsApp
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
