import { setRequestLocale } from 'next-intl/server';
import { Card, Chip, Title, dateFr } from '@/components/admin/ui';
import { mailboxConfigured } from '@/lib/admin/mailbox';
import { productionConfigProblems } from '@/lib/config-check';
import { connectDb } from '@/lib/db';
import { paypalConfigured } from '@/lib/payments/paypal';
import { BillingEvent } from '@/models/BillingEvent';
import { SystemEvent } from '@/models/SystemEvent';

type Row = { label: string; state: 'good' | 'warn' | 'bad' | 'muted'; text: string; detail?: string };
const STATE = { good: 'OK', warn: 'À vérifier', bad: 'Problème', muted: 'Inconnu' };

export default async function AdminHealth({ params }: PageProps<'/[locale]/admin/health'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connectDb();
  const now = new Date();
  const week = new Date(now.getTime() - 7 * 86_400_000);
  const [crons, sent, failed, lastFailure, lastSale, outreach] = await Promise.all([
    SystemEvent.find({ kind: 'cron' }).sort({ at: -1 }).limit(10).lean(),
    SystemEvent.countDocuments({ kind: 'email', ok: true, at: { $gte: week } }),
    SystemEvent.countDocuments({ kind: 'email', ok: false, at: { $gte: week } }),
    SystemEvent.findOne({ kind: 'email', ok: false, at: { $gte: week } }).sort({ at: -1 }).lean(),
    BillingEvent.findOne().sort({ receivedAt: -1 }).select('receivedAt').lean(),
    SystemEvent.findOne({ kind: 'outreach' }).sort({ at: -1 }).lean(),
  ]);
  const cron = crons[0];
  const late = cron && now.getTime() - cron.at.getTime() > 26 * 3_600_000;
  const problems = productionConfigProblems(process.env);
  const paypalLive = process.env.PAYPAL_ENV === 'live';
  const rows: Row[] = [
    { label: 'Tâche quotidienne', state: !cron ? 'muted' : !cron.ok || late ? 'bad' : 'good', text: cron ? `Dernier passage le ${dateFr(cron.at, true)}` : 'Pas encore de passage enregistré : le prochain est à 8 h (heure de Paris en hiver).', detail: cron?.error ?? undefined },
    { label: 'E-mails', state: failed ? 'bad' : sent ? 'good' : 'muted', text: `${sent} envoyé(s), ${failed} en échec sur 7 jours`, detail: lastFailure?.error ?? undefined },
    { label: 'Prospection', state: !mailboxConfigured() || !outreach ? 'muted' : outreach.ok ? 'good' : 'bad', text: !mailboxConfigured() ? 'Boîte d’envoi non connectée.' : outreach ? `Dernier passage le ${dateFr(outreach.at, true)} : ${(outreach.details as { sent?: number } | undefined)?.sent ?? 0} envoi(s)` : 'Pas encore de passage.', detail: outreach?.error ?? undefined },
    { label: 'Ventes Gumroad', state: lastSale ? 'good' : 'muted', text: lastSale ? `Dernier signal reçu le ${dateFr(lastSale.receivedAt, true)}` : 'Aucune vente signalée pour l’instant.' },
    { label: 'Paiement PayPal', state: paypalConfigured() ? (paypalLive ? 'good' : 'warn') : 'muted', text: !paypalConfigured() ? 'Non configuré.' : paypalLive ? 'Paiements réels.' : 'Mode test : aucun argent réel.' },
    { label: 'Configuration', state: problems.length ? 'warn' : 'good', text: problems.length ? `${problems.length} point(s) à revoir` : 'Tout est renseigné.', detail: problems.join(' · ') || undefined },
  ];
  const report = (d: unknown) => {
    const r = (d ?? {}) as Record<string, number>;
    return [`${r.reminders_sent ?? 0} relance(s) client`, `${r.recurring_drafts ?? 0} brouillon(s) récurrent(s)`, `${r.onboarding ?? 0} e-mail(s) de démarrage`, `${r.expired ?? 0} accès terminé(s)`].join(' · ');
  };

  return (
    <>
      <Title title="Santé du service" subtitle="Ce qui tourne en arrière-plan, et ce qui coince." />
      <Card>
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.label} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <span className="min-w-0">
                <strong className="block">{r.label}</strong>
                <span className="block text-sm text-muted">{r.text}</span>
                {r.detail && <span className="mt-1 block break-words text-xs text-loss">{r.detail}</span>}
              </span>
              <Chip tone={r.state}>{STATE[r.state]}</Chip>
            </li>
          ))}
        </ul>
      </Card>
      {crons.length > 0 && (
        <Card title="Derniers passages">
          <ul className="flex flex-col gap-2 text-sm">
            {crons.map((c) => (
              <li key={String(c._id)}>
                <strong>{dateFr(c.at, true)}</strong> <span className="text-muted">{c.ok ? report(c.details) : c.error}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
