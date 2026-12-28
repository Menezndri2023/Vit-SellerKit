import { ObjectId } from 'mongodb';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { CampaignButtons, CampaignForm } from '@/components/admin/campaign';
import { Card, Chip, Stat, Title, dateFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { mailboxAddress } from '@/lib/admin/mailbox';
import { eligible } from '@/lib/admin/outreach';
import { STAGE_LABEL, type ProspectStage } from '@/lib/admin/prospects';
import { CAMPAIGN_STATUS, blockedReason, render } from '@/lib/admin/sequence';
import { connectDb } from '@/lib/db';
import { Campaign } from '@/models/Campaign';
import { Prospect } from '@/models/Prospect';

export default async function AdminCampaign({ params }: PageProps<'/[locale]/admin/campaigns/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!ObjectId.isValid(id)) notFound();
  await connectDb();
  const c = await Campaign.findById(id).lean();
  if (!c) notFound();
  const [people, waiting, others] = await Promise.all([
    Prospect.find({ campaignId: id }).sort({ lastSentAt: -1, createdAt: 1 }).lean(),
    eligible(),
    Prospect.find({ campaignId: { $exists: false }, stage: 'new' }).select('channel contact country stage optedOut message').lean(),
  ]);
  const steps = (c.steps ?? []).map((s) => ({ day: s.day ?? 0, subject: s.subject ?? '', body: s.body ?? '' }));
  const box = mailboxAddress();
  const active = c.status === 'active';
  const status = CAMPAIGN_STATUS[c.status ?? 'draft'];
  const example = waiting[0] ?? people[0];
  const reasons = new Map<string, number>();
  for (const p of others) {
    const r = blockedReason(p);
    if (r) reasons.set(r, (reasons.get(r) ?? 0) + 1);
  }
  const list = [...people, ...waiting];

  return (
    <>
      <Title title={c.name} subtitle={active ? 'Les messages partent seuls, du lundi au vendredi matin.' : 'Rien ne part tant que tu ne l’as pas lancée.'}>
        <Chip tone={status.tone}>{status.label}</Chip>
      </Title>
      {!box && (
        <Card title="Il manque la boîte d’envoi" hint="Une adresse Gmail réservée à la prospection. Les e-mails de Margokit passent par un autre service, qui interdit ce type de message.">
          <ol className="flex list-decimal flex-col gap-2 ps-5 text-sm">
            <li>Crée une adresse Gmail pour la prospection et active la validation en deux étapes.</li>
            <li>Dans le compte Google, ouvre « Mots de passe des applications » et crée-en un.</li>
            <li>Dans Vercel, ajoute OUTREACH_USER (l’adresse) et OUTREACH_PASSWORD (ce mot de passe), puis redéploie.</li>
          </ol>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={active ? 'Dans la campagne' : 'Prêts à recevoir'} value={String(active ? people.length : list.length)} />
        <Stat label="Messages envoyés" value={String(people.reduce((n, p) => n + (p.sent ?? 0), 0))} />
        <Stat label="Réponses" value={String(people.filter((p) => ['replied', 'trial', 'won'].includes(p.stage ?? '')).length)} />
        <Stat label="Terminés sans suite" value={String(people.filter((p) => p.stage === 'lost').length)} />
      </div>
      <Card>
        <CampaignButtons id={id} active={active} people={list.length} first={dateFr(c.startAt > new Date() ? c.startAt : new Date())} ready={Boolean(box)} />
        {box && <p className="mt-3 text-sm text-muted">Envoi et lecture des réponses avec {box}.</p>}
        {active && waiting.length > 0 && <p className="mt-3 text-sm text-warn">{waiting.length} nouveau(x) prospect(s) peuvent la rejoindre : mets en pause, puis relance.</p>}
      </Card>
      {example && steps[0] && (
        <Card title="Ce que recevra la première personne" hint={`${example.name} · ${example.contact}`}>
          <p className="font-semibold">{render(steps[0].subject, example)}</p>
          <p className="mt-3 whitespace-pre-line rounded-xl bg-bg p-4 text-sm leading-relaxed">{render(steps[0].body, example)}</p>
        </Card>
      )}
      <Card title="Messages">
        <CampaignForm key={+new Date(c.updatedAt)} id={id} locked={active} initial={{ name: c.name, startAt: c.startAt.toISOString().slice(0, 10), dailyLimit: c.dailyLimit ?? 8, steps }} />
      </Card>
      <Card title="Personnes" hint={list.length ? undefined : 'Importe des prospects avec une adresse e-mail professionnelle.'}>
        <ul className="divide-y divide-line">
          {list.map((p) => (
            <li key={String(p._id)}>
              <Link href={`/admin/prospects/${p._id}`} className="flex items-center justify-between gap-4 py-3 hover:underline">
                <span className="min-w-0">
                  <strong className="block truncate text-sm">{p.name}</strong>
                  <span className="block truncate text-xs text-muted">{p.contact}</span>
                </span>
                <span className="shrink-0 text-end text-xs text-muted">
                  {STAGE_LABEL[p.stage as ProspectStage]}
                  {p.lastSentAt && <span className="block">Message {p.sent}/{steps.length} le {dateFr(p.lastSentAt)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {reasons.size > 0 && (
          <div className="mt-4 rounded-xl bg-bg p-4 text-sm">
            <p className="font-semibold">Prospects laissés de côté</p>
            <ul className="mt-1 text-muted">
              {[...reasons].map(([r, n]) => (
                <li key={r}>{n} : {r}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </>
  );
}
