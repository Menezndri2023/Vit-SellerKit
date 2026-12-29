import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/session';
import LocaleSwitcher from './LocaleSwitcher';
import Logo from './Logo';
import SiteMenu from './SiteMenu';

export default async function SiteHeader() {
  const t = await getTranslations('nav');
  const session = await getSession().catch(() => null);
  const links = [
    { href: '/calculator', label: t('calculator') },
    { href: '/invoice-generator', label: t('invoiceGenerator') },
    { href: '/packs', label: t('packs') },
    { href: '/guides', label: t('guides') },
    { href: '/#pricing', label: t('pricing') },
  ];

  return (
    <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-5 sm:gap-3 sm:px-6">
      <Logo />
      <nav className="flex items-center gap-1 text-sm xl:gap-0.5 font-medium">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="hidden whitespace-nowrap rounded-lg px-2 py-2 text-muted hover:bg-surface xl:block">
            {l.label}
          </Link>
        ))}
        <LocaleSwitcher className="max-xl:hidden" />
        {session ? (
          <Link href="/app" className="whitespace-nowrap rounded-xl bg-ink px-4 py-2 text-bg hover:opacity-90 max-xl:me-1 max-xl:py-3">
            {t('openApp')}
          </Link>
        ) : (
          <>
            {/* Signing in must stay in sight on a phone; signing up is the first button of the page */}
            <Link href="/login" className="whitespace-nowrap rounded-xl px-2.5 py-2 text-muted hover:bg-surface max-xl:me-1 max-xl:border max-xl:border-line max-xl:bg-surface max-xl:px-4 max-xl:py-3 max-xl:text-ink max-sm:px-3">
              {t('login')}
            </Link>
            <Link href="/signup" className="whitespace-nowrap rounded-xl bg-primary px-4 py-2 font-semibold text-on-primary hover:brightness-95 max-xl:me-1 max-xl:py-3 max-sm:hidden">
              {t('signup')}
            </Link>
          </>
        )}
        <SiteMenu label={t('menu')} links={links} />
      </nav>
    </header>
  );
}
