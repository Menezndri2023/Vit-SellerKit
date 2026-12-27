import { setRequestLocale } from 'next-intl/server';
import { ImportProspects, ProspectForm } from '@/components/admin/forms';
import { Card, Chip, Filters, Title, dateFr } from '@/components/admin/ui';
import { SearchBox } from '@/components/app/ListPage';
import { Link } from '@/i18n/navigation';
import { CHANNEL_LABEL, PROSPECT_STAGES, STAGE_LABEL, TARGET_LABEL, type ProspectStage } from '@/lib/admin/prospects';
import { connectDb } from '@/lib/db';
import { Prospect } from '@/models/Prospect';

const LIMIT = 200;

export default async function AdminProspects({ params, searchParams }: PageProps<'/[locale]/admin/prospects'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().toLowerCase().slice(0, 100) : '';
  const stage = PROSPECT_STAGES.find((s) => s === sp.stage);
  await connectDb();
  const all = await Prospect.find().select('name stage channel target city country nextAt contact contactedAt').sort({ nextAt: 1, createdAt: 1 }).limit(5000).lean();
  const found = all.filter((p) => !q || [p.name, p.contact, p.city].some((v) => v?.toLowerCase().includes(q)));
  const list = found.filter((p) => !stage || p.stage === stage);
  const now = new Date();

  return (
    <>
      <Title title="Prospects" subtitle="Ceux qui pourraient acheter un pack ou Margokit Pro.">
        <SearchBox placeholder="Rechercher un prospect" defaultValue={typeof sp.q === 'string' ? sp.q : ''} />
      </Title>
      <Filters label="Étape" current={stage ?? 'all'} href={(k) => `/admin/prospects?${new URLSearchParams({ ...(q ? { q } : {}), ...(k !== 'all' ? { stage: k } : {}) })}`} items={[{ key: 'all', label: 'Tous', n: found.length }, ...PROSPECT_STAGES.map((s) => ({ key: s, label: STAGE_LABEL[s], n: found.filter((p) => p.stage === s).length }))]} />
      {list.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.slice(0, LIMIT).map((p) => {
            const due = p.nextAt && p.nextAt <= now && p.stage !== 'won' && p.stage !== 'lost';
            return (
              <li key={String(p._id)}>
                <Link href={`/admin/prospects/${p._id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-bg">
                  <span className="min-w-0">
                    <strong className="block truncate">{p.name}</strong>
                    <span className="block truncate text-sm text-muted">{[CHANNEL_LABEL[p.channel ?? 'other'], TARGET_LABEL[p.target ?? 'packs'], p.city, p.country].filter(Boolean).join(' · ')}</span>
                    {p.contactedAt && <span className="block text-xs font-semibold text-profit">✓ Message envoyé le {dateFr(p.contactedAt)}</span>}
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <Chip tone={p.stage === 'won' ? 'good' : p.stage === 'lost' ? 'bad' : 'muted'}>{STAGE_LABEL[p.stage as ProspectStage]}</Chip>
                    {p.nextAt && <span className={`text-xs ${due ? 'font-semibold text-warn' : 'text-muted'}`}>{due ? 'À faire' : `Relance le ${dateFr(p.nextAt)}`}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-6 text-muted">{all.length ? 'Aucun prospect ne correspond.' : 'Ajoute ton premier prospect, ou importe ta liste.'}</p>
      )}
      {list.length > LIMIT && <p className="text-sm text-muted">Les {LIMIT} premiers sont affichés : utilise la recherche ou une étape.</p>}

      <Card title="Importer un fichier" hint="Un fichier CSV : l’export de Google Sheets ou d’Excel.">
        <ImportProspects />
      </Card>
      <details className="group rounded-2xl border border-line bg-surface">
        <summary className="cursor-pointer list-none p-5 font-display text-lg font-bold sm:px-6 [&::-webkit-details-marker]:hidden">+ Ajouter un prospect</summary>
        <div className="border-t border-line p-5 sm:p-6">
          <ProspectForm initial={{}} />
        </div>
      </details>
      <p className="text-xs text-muted">Rien ne part d’ici : tu ouvres la conversation et tu envoies toi-même. Seule une campagne lancée dans « Envois automatiques » écrit à ta place. Garde seulement des contacts publiés par l’entreprise, et supprime quiconque te le demande.</p>
    </>
  );
}
