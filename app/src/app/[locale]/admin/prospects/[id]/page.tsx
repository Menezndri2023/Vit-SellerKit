import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { DeleteProspect, ProspectActions, ProspectForm, ProspectNote } from '@/components/admin/forms';
import { Card, Chip, Title, dateFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { CHANNEL_LABEL, STAGE_LABEL, TARGET_LABEL, openLink, type ProspectStage } from '@/lib/admin/prospects';
import { connectDb } from '@/lib/db';
import { Prospect } from '@/models/Prospect';

export default async function AdminProspect({ params }: PageProps<'/[locale]/admin/prospects/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!/^[0-9a-f]{24}$/.test(id)) notFound();
  await connectDb();
  const p = await Prospect.findById(id).lean();
  if (!p) notFound();
  const v = (x: string | null | undefined) => x ?? undefined;
  // After a first message by hand, one short follow-up is ready
  const message = p.stage === 'contacted' ? `Bonjour ${p.name}, je reviens vers vous une seule fois au sujet de mon message. Si ça ne vous intéresse pas, dites-le-moi et je ne vous écris plus.` : v(p.message);
  return (
    <>
      <Link href="/admin/prospects" className="text-sm text-muted hover:text-ink">
        ← Prospects
      </Link>
      <Title title={p.name} subtitle={[TARGET_LABEL[p.target ?? 'packs'], p.city, p.country].filter(Boolean).join(' · ')}>
        <Chip tone={p.stage === 'won' ? 'good' : p.stage === 'lost' ? 'bad' : 'muted'}>{STAGE_LABEL[p.stage as ProspectStage]}</Chip>
      </Title>
      <Card title="Prochaine action" hint={p.nextAt ? `Relance prévue le ${dateFr(p.nextAt)}` : 'Aucune relance prévue.'}>
        {p.campaignId && <p className="mb-4 text-sm font-semibold text-primary-ink"><Link href={`/admin/campaigns/${p.campaignId}`} className="underline">Suivi par une campagne</Link> : {p.sent ?? 0} message(s) envoyé(s).</p>}
        {message && (
          <p dir="auto" className="mb-4 whitespace-pre-line rounded-xl bg-bg p-4 text-sm leading-relaxed">
            {message}
          </p>
        )}
        <ProspectActions id={id} stage={p.stage ?? 'new'} link={openLink({ ...p, message })} message={message} channel={CHANNEL_LABEL[p.channel ?? 'other']} />
        {p.url && (
          <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-semibold text-primary-ink underline">
            Voir son site
          </a>
        )}
      </Card>
      <Card title="Échanges">
        <ProspectNote id={id} />
        <ul className="mt-4 flex flex-col gap-2 text-sm">
          {[...(p.history ?? [])].reverse().map((h, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span dir="auto">{h.text}</span>
              <span className="shrink-0 text-muted">{dateFr(h.at)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Fiche">
        <ProspectForm key={String(p.updatedAt)} initial={{ id, name: p.name, kind: v(p.kind), target: v(p.target), channel: v(p.channel), contact: v(p.contact), url: v(p.url), country: v(p.country), city: v(p.city), message: v(p.message), nextAt: p.nextAt?.toISOString().slice(0, 10) }} />
      </Card>
      <DeleteProspect id={id} />
    </>
  );
}
