'use client';

import { useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';

/** Admin menu, grouped by what the owner is doing. The admin area is written in French only (one reader). */
const GROUPS = [
  { label: null, items: [{ label: 'Aujourd’hui', href: '/admin' }] },
  { label: 'Clients', items: [{ label: 'Utilisateurs', href: '/admin/users' }, { label: 'Prospects', href: '/admin/prospects' }, { label: 'Avis', href: '/admin/reviews' }] },
  { label: 'Argent', items: [{ label: 'Ventes', href: '/admin/sales' }, { label: 'Codes d’accès', href: '/admin/codes' }] },
  { label: 'Communication', items: [{ label: 'Envois automatiques', href: '/admin/campaigns' }, { label: 'Newsletter', href: '/admin/newsletter' }] },
  { label: 'Technique', items: [{ label: 'Santé du service', href: '/admin/health' }, { label: 'Journal', href: '/admin/activity' }] },
] as const;

export default function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));
  const current = GROUPS.flatMap((g) => [...g.items] as { label: string; href: string }[]).find((i) => active(i.href));
  return (
    <nav aria-label="Administration" className="border-b border-line bg-surface lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-e">
      <button type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between px-4 py-3 font-semibold lg:hidden">
        {current?.label ?? 'Menu'}
        <span aria-hidden className={`text-muted transition ${open ? 'rotate-90' : ''}`}>›</span>
      </button>
      <div id="admin-menu" className={`${open ? 'flex' : 'hidden'} flex-col gap-5 px-4 pb-4 lg:sticky lg:top-0 lg:flex lg:py-6`}>
        {GROUPS.map((g) => (
          <div key={g.label ?? 'main'} className="flex flex-col gap-0.5">
            {g.label && <p className="px-3 pb-1 text-xs font-bold uppercase tracking-wider text-muted">{g.label}</p>}
            {g.items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                onClick={() => setOpen(false)}
                aria-current={active(i.href) ? 'page' : undefined}
                className={`rounded-xl px-3 py-2.5 text-sm ${active(i.href) ? 'bg-primary-soft font-semibold text-primary-ink' : 'font-medium text-muted hover:bg-bg hover:text-ink'}`}
              >
                {i.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
