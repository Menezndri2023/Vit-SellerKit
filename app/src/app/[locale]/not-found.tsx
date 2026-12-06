import { getTranslations } from 'next-intl/server';
import Logo from '@/components/Logo';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 py-8">
      <Logo />
      <div className="my-auto py-16">
        <p className="font-display text-7xl font-extrabold text-primary-ink">404</p>
        <h1 className="mt-4 font-display text-3xl font-bold">{t('title')}</h1>
        <p className="mt-3 text-lg text-muted">{t('text')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="grid h-12 place-items-center rounded-xl bg-primary px-6 font-semibold text-on-primary hover:brightness-95">
            {t('home')}
          </Link>
          <Link href="/app" className="grid h-12 place-items-center rounded-xl border border-line bg-surface px-6 font-semibold hover:bg-bg">
            {t('app')}
          </Link>
          <Link href="/invoice-generator" className="grid h-12 place-items-center px-2 font-semibold text-primary-ink hover:underline">
            {t('generator')}
          </Link>
        </div>
      </div>
    </main>
  );
}
