import { setRequestLocale } from 'next-intl/server';
import { Filters, Title, dateFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { actionLabel } from '@/lib/admin/actions-label';
import { loadPeople } from '@/lib/admin/people';
import { connectDb } from '@/lib/db';
import { AuditLog } from '@/models/AuditLog';

const KINDS = { all: {}, admin: { action: /^admin\./ }, documents: { action: /^document\./ }, payments: { action: /^(payment|plan|referral)\./ } };

export default async function AdminActivity({ params, searchParams }: PageProps<'/[locale]/admin/activity'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { kind: k } = await searchParams;
  const kind = (typeof k === 'string' && k in KINDS ? k : 'all') as keyof typeof KINDS;
  await connectDb();
  const [counts, log] = await Promise.all([
    Promise.all((Object.keys(KINDS) as (keyof typeof KINDS)[]).map((x) => AuditLog.countDocuments(KINDS[x]))),
    AuditLog.find(KINDS[kind]).sort({ at: -1 }).limit(200).lean(),
  ]);
  const names = new Map((await loadPeople([...new Set(log.map((l) => l.userId))])).map((p) => [p.id, p.name || p.email]));
  const labels = { all: 'Tout', admin: 'Administration', documents: 'Documents', payments: 'Paiements' };
  return (
    <>
      <Title title="Journal" subtitle="Les 200 dernières actions, sans le contenu des documents." />
      <Filters label="Type d’action" current={kind} href={(x) => `/admin/activity${x === 'all' ? '' : `?kind=${x}`}`} items={(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((x, i) => ({ key: x, label: labels[x], n: counts[i] }))} />
      {log.length === 0 ? (
        <p className="text-muted">Aucune action.</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {log.map((l) => (
            <li key={String(l._id)} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
              <span className="min-w-0">
                <span className="block font-medium">{actionLabel(l.action)}</span>
                {names.has(l.userId) && (
                  <Link href={`/admin/users/${l.userId}`} className="block truncate text-muted hover:underline">
                    {names.get(l.userId)}
                  </Link>
                )}
              </span>
              <span className="shrink-0 text-muted">{dateFr(l.at, true)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
