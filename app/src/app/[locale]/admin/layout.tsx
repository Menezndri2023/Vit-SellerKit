import type { Metadata } from 'next';
import Logo from '@/components/Logo';
import AdminNav from '@/components/admin/AdminNav';
import { Link } from '@/i18n/navigation';
import { requireConsent } from '@/lib/consent';
import { connectDb } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: null, title: 'Administration — Margokit' };

export default async function AdminLayout({ children, params }: LayoutProps<'/[locale]/admin'>) {
  const { locale } = await params;
  const admin = await requireAdmin(locale);
  await connectDb();
  await requireConsent(admin.id, locale, '/admin');
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo href="/admin" />
          <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-bg">Admin</span>
        </div>
        <Link href="/app" className="text-sm font-medium text-muted hover:text-ink">
          Mon espace <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
        </Link>
      </header>
      <div className="flex flex-1 flex-col lg:flex-row">
        <AdminNav />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto flex max-w-5xl flex-col gap-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
