import { setRequestLocale } from 'next-intl/server';
import { SearchBox } from '@/components/app/ListPage';
import { Chip, Filters, Title, dateFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { loadPeople, type Access } from '@/lib/admin/people';
import { USER_STAGES, USER_STAGE_LABEL, type UserStage } from '@/lib/admin/stages';
import { connectDb } from '@/lib/db';

const PAGE = 50;
export const STAGE_TONE: Record<UserStage, 'muted' | 'good' | 'warn'> = { unverified: 'warn', empty: 'warn', ready: 'muted', invoicing: 'good', paying: 'good' };
const ACCESS: Record<Access, string> = { free: 'Gratuit', trial: 'Essai Pro', offered: 'Pro offert', paid: 'Pro' };

export default async function AdminUsers({ params, searchParams }: PageProps<'/[locale]/admin/users'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : '';
  const stage = USER_STAGES.find((s) => s === sp.stage);
  const mail = sp.mail === 'yes' || sp.mail === 'no' ? sp.mail : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  await connectDb();
  const all = await loadPeople();
  const needle = q.toLowerCase();
  const found = all.filter((p) => !needle || p.email.toLowerCase().includes(needle) || p.name.toLowerCase().includes(needle));
  const written = (p: (typeof all)[number]) => Boolean(p.lastEmailAt);
  const inStage = found.filter((p) => !stage || p.stage === stage);
  const list = inStage.filter((p) => !mail || written(p) === (mail === 'yes'));
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const href = (key: string, n = 1, m: string | undefined = mail) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(m && m !== 'all' ? { mail: m } : {}), ...(key !== 'all' ? { stage: key } : {}), ...(n > 1 ? { page: String(n) } : {}) })}`;

  return (
    <>
      <Title title="Utilisateurs" subtitle="Où en est chacun, de l’inscription au paiement.">
        <SearchBox placeholder="Rechercher par e-mail ou nom" defaultValue={q} />
      </Title>
      <Filters label="Étape" current={stage ?? 'all'} href={href} items={[{ key: 'all', label: 'Tous', n: found.length }, ...USER_STAGES.map((s) => ({ key: s, label: USER_STAGE_LABEL[s], n: found.filter((p) => p.stage === s).length }))]} />
      <Filters label="Messages" current={mail ?? 'all'} href={(m) => href(stage ?? 'all', 1, m)} items={[{ key: 'all', label: 'Écrits ou non', n: inStage.length }, { key: 'no', label: 'Pas encore écrit', n: inStage.filter((p) => !written(p)).length }, { key: 'yes', label: 'Déjà écrit', n: inStage.filter(written).length }]} />
      {list.length === 0 ? (
        <p className="text-muted">Personne ici.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.slice((page - 1) * PAGE, page * PAGE).map((p) => (
            <li key={p.id}>
              <Link href={`/admin/users/${p.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-bg">
                <span className="min-w-0">
                  <strong className="block truncate">{p.name || p.email}</strong>
                  <span className="block truncate text-sm text-muted">{p.email}</span>
                  <span className="block text-xs text-muted">
                    Inscrit le {dateFr(p.createdAt)} · {p.issued} facture{p.issued > 1 ? 's' : ''} ou devis {p.lastSeenAt ? ` · vu le ${dateFr(p.lastSeenAt)}` : ''}
                  </span>
                  {p.lastEmailAt && <span className="mt-0.5 block text-xs font-semibold text-profit">✓ Message envoyé le {dateFr(p.lastEmailAt, true)}</span>}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <Chip tone={STAGE_TONE[p.stage]}>{USER_STAGE_LABEL[p.stage]}</Chip>
                  <span className="text-xs font-medium text-muted">{p.isAdmin ? 'Admin' : ACCESS[p.access]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm font-semibold">
          {page > 1 ? <Link href={href(stage ?? 'all', page - 1)}>← Précédent</Link> : <span />}
          <span className="text-muted">
            {page} / {pages}
          </span>
          {page < pages ? <Link href={href(stage ?? 'all', page + 1)}>Suivant →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
