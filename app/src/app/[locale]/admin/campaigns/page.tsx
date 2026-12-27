import { setRequestLocale } from 'next-intl/server';
import { NewCampaign, UserEmailsSwitch } from '@/components/admin/campaign';
import { Card, Chip, Title, dateFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { CAMPAIGN_STATUS } from '@/lib/admin/sequence';
import { connectDb } from '@/lib/db';
import { AuditLog } from '@/models/AuditLog';
import { Campaign } from '@/models/Campaign';
import { Prospect } from '@/models/Prospect';
import { settingOn } from '@/models/Setting';

const SERIES = [
  ['Jour 1', 'Pas encore de facture : comment faire la première.'],
  ['Jour 4', 'Toujours pas de facture : un coup de main. Sinon : comment partager la facture.'],
  ['Jour 8', 'A déjà facturé et n’est pas Pro : ce que Pro apporte.'],
  ['Jour 14', 'Pas de facture : ce qui l’a arrêté. Sinon : son avis.'],
];

export default async function AdminCampaigns({ params }: PageProps<'/[locale]/admin/campaigns'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connectDb();
  const [on, campaigns, auto, counts] = await Promise.all([
    settingOn('userEmails', true),
    Campaign.find().sort({ createdAt: -1 }).lean(),
    AuditLog.find({ action: 'auto.email' }).sort({ at: -1 }).limit(5).lean(),
    Prospect.aggregate<{ _id: string; people: number; replied: number }>([{ $match: { campaignId: { $exists: true } } }, { $group: { _id: '$campaignId', people: { $sum: 1 }, replied: { $sum: { $cond: [{ $in: ['$stage', ['replied', 'trial', 'won']] }, 1, 0] } } } }]),
  ]);

  return (
    <>
      <Title title="Envois automatiques" subtitle="Ce que Margokit envoie sans toi." />
      <Card title="Aux nouveaux inscrits" hint="Un message au plus par jour, dans leur langue. Rien si tu leur as écrit depuis moins de 5 jours, ou s’ils se sont désinscrits.">
        <ul className="divide-y divide-line">
          {SERIES.map(([day, text]) => (
            <li key={day} className="flex gap-4 py-3 text-sm first:pt-0">
              <strong className="w-16 shrink-0">{day}</strong>
              <span className="text-muted">{text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Chip tone={on ? 'good' : 'warn'}>{on ? 'Actif' : 'En pause'}</Chip>
          <UserEmailsSwitch on={on} />
        </div>
        {auto.length > 0 && (
          <ul className="mt-5 flex flex-col gap-2 border-t border-line pt-4 text-sm">
            {auto.map((a) => (
              <li key={String(a._id)} className="flex justify-between gap-4">
                <Link href={`/admin/users/${a.targetId}`} className="truncate font-medium hover:underline">{String((a.details as { subject?: string } | undefined)?.subject ?? 'Message')}</Link>
                <span className="shrink-0 text-muted">{dateFr(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Aux prospects" hint="Une série d’e-mails avec relances. Elle s’arrête dès que la personne répond.">
        {campaigns.length > 0 && (
          <ul className="mb-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {campaigns.map((c) => {
              const n = counts.find((x) => x._id === String(c._id));
              const s = CAMPAIGN_STATUS[c.status ?? 'draft'];
              return (
                <li key={String(c._id)}>
                  <Link href={`/admin/campaigns/${c._id}`} className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-bg">
                    <span className="min-w-0">
                      <strong className="block truncate">{c.name}</strong>
                      <span className="block text-sm text-muted">{n ? `${n.people} personne(s) · ${n.replied} réponse(s)` : 'Pas encore lancée'}</span>
                    </span>
                    <Chip tone={s.tone}>{s.label}</Chip>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <NewCampaign />
      </Card>
    </>
  );
}
