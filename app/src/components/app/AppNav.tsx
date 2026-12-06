'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { authClient } from '@/lib/auth-client';

const icons: Record<string, string> = {
  dashboard: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  revenue: 'M3 3h2v16h16v2H3V3Zm4 10h3v5H7v-5Zm5-5h3v10h-3V8Zm5 3h3v7h-3v-7Z',
  documents: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm-1 7V3.5L18.5 9H13ZM8 13h8v2H8v-2Zm0 4h8v2H8v-2Z',
  clients: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13Zm8 0h-1a4.2 4.2 0 0 1 2 3.5V19h6v-2.5c0-2.3-4.7-3.5-7-3.5Z',
  expenses: 'M21 7H5a1 1 0 0 1 0-2h14V3H5a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h16V7Zm-3 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z',
  products: 'M20 7 12 3 4 7v10l8 4 8-4V7Zm-8 11.8-6-3V9.2l6 3v6.6Zm1-8.3L7.2 7.7 12 5.3l4.8 2.4L13 10.5Z',
  settings: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-1.7-1L15 3.3h-4l-.4 2.6c-.6.3-1.2.6-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.3 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.2-1.6ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z',
  admin: 'M12 1 3 5v6c0 5.6 3.8 10.7 9 12 5.2-1.3 9-6.4 9-12V5l-9-4Zm0 11h7c-.5 4.1-3.3 7.8-7 8.9V12H5V6.3l7-3.1V12Z',
  more: 'M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  signOut: 'M10 17v-3H3v-4h7V7l5 5-5 5Zm9-14H12v2h7v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z',
  plan: 'M12 2 9.2 8.6 2 9.2l5.5 4.7L5.8 21 12 17.3 18.2 21l-1.7-7.1L22 9.2l-7.2-.6L12 2Z',
};

function Icon({ name }: { name: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor">
      <path d={icons[name]} />
    </svg>
  );
}

export default function AppNav({ isAdmin, userName }: { isAdmin: boolean; userName: string }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const router = useRouter();
  const items = [
    { key: 'dashboard', href: '/app' },
    { key: 'revenue', href: '/app/revenue' },
    { key: 'expenses', href: '/app/expenses' },
    { key: 'documents', href: '/app/documents' },
    { key: 'clients', href: '/app/clients' },
    { key: 'products', href: '/app/products' },
    { key: 'settings', href: '/app/settings' },
    { key: 'plan', href: '/activate' },
    ...(isAdmin ? [{ key: 'admin', href: '/admin' }] : []),
  ] as const;
  const pick = (...keys: string[]) => keys.map((k) => items.find((i) => i.key === k)).filter((i): i is (typeof items)[number] => Boolean(i));
  const groups = [
    { label: null, items: pick('dashboard') },
    { label: t('groupSell'), items: pick('documents', 'clients', 'products') },
    { label: t('groupMoney'), items: pick('revenue', 'expenses') },
  ];
  const account = pick('settings', 'plan', 'admin');
  const active = (href: string) => (href === '/app' ? pathname === '/app' : pathname.startsWith(href));
  // Phones: 4 main tabs, the rest (and signing out) in the "More" sheet
  const MAIN = ['dashboard', 'documents', 'revenue', 'clients'];
  const tabs = items.filter((i) => MAIN.includes(i.key));
  const extra = items.filter((i) => !MAIN.includes(i.key));
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = extra.some((i) => active(i.href));

  async function signOut() {
    await authClient.signOut();
    router.push('/');
    router.refresh();
  }

  return (
    <>
      {/* Desktop sidebar: one main action, then the menu grouped by what the user is doing */}
      <nav aria-label={t('menu')} className="hidden w-64 shrink-0 flex-col gap-5 border-e border-line bg-surface p-4 lg:flex">
        <Link href="/app/documents/new?type=invoice" className="grid h-11 place-items-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary hover:brightness-95">
          {t('newInvoice')}
        </Link>
        {groups.map((g) => (
          <div key={g.label ?? 'main'} className="flex flex-col gap-0.5">
            {g.label && <p className="px-3 pb-1 text-xs font-bold uppercase tracking-wider text-muted">{g.label}</p>}
            {g.items.map((i) => (
              <Link
                key={i.key}
                href={i.href}
                aria-current={active(i.href) ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${active(i.href) ? 'bg-primary-soft font-semibold text-primary-ink' : 'text-muted hover:bg-bg hover:text-ink'}`}
              >
                <Icon name={i.key} />
                {t(i.key)}
              </Link>
            ))}
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-0.5 border-t border-line pt-4">
          {account.map((i) => (
            <Link
              key={i.key}
              href={i.href}
              aria-current={active(i.href) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${active(i.href) ? 'bg-primary-soft font-semibold text-primary-ink' : 'text-muted hover:bg-bg hover:text-ink'}`}
            >
              <Icon name={i.key} />
              {t(i.key)}
            </Link>
          ))}
          <p className="mt-2 truncate px-3 text-sm font-medium">{userName}</p>
          <button type="button" onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm text-muted hover:bg-bg hover:text-ink">
            <Icon name="signOut" />
            {t('signOut')}
          </button>
        </div>
      </nav>

      {/* Mobile bottom bar */}
      {moreOpen && (
        <div className="fixed inset-0 z-30 lg:hidden" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-0 bg-ink/30" />
          <div id="more-sheet" role="dialog" aria-label={t('more')} className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <p className="truncate px-3 pb-2 text-sm text-muted">{userName}</p>
            {extra.map((i) => (
              <Link key={i.key} href={i.href} onClick={() => setMoreOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-base font-medium ${active(i.href) ? 'bg-primary-soft text-primary-ink' : 'text-ink'}`}>
                <Icon name={i.key} />
                {t(i.key)}
              </Link>
            ))}
            <button type="button" onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-xl border-t border-line px-3 py-3 text-start text-base font-medium text-muted">
              <Icon name="signOut" />
              {t('signOut')}
            </button>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {tabs.map((i) => (
          <Link
            key={i.key}
            href={i.href}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active(i.href) ? 'text-primary-ink' : 'text-muted'}`}
          >
            <Icon name={i.key} />
            <span className="max-w-full truncate px-1">{t(i.key === 'dashboard' ? 'home' : i.key)}</span>
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="more-sheet"
          onClick={() => setMoreOpen((o) => !o)}
          className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${moreActive || moreOpen ? 'text-primary-ink' : 'text-muted'}`}
        >
          <Icon name="more" />
          <span>{t('more')}</span>
        </button>
      </nav>
    </>
  );
}
