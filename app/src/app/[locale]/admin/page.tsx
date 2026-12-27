import { setRequestLocale } from 'next-intl/server';
import { TaskButtons, TaskForm } from '@/components/admin/forms';
import { Card, Chip, Stat, Title, dateFr, moneyFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { funnel, loadPeople } from '@/lib/admin/people';
import { USER_STAGE_LABEL } from '@/lib/admin/stages';
import { todayTodos } from '@/lib/admin/todo';
import { connectDb } from '@/lib/db';
import { AdminTask } from '@/models/AdminTask';
import { BillingEvent } from '@/models/BillingEvent';

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)} %` : '—');

export default async function AdminToday({ params }: PageProps<'/[locale]/admin'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connectDb();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const people = await loadPeople();
  const users = people.filter((p) => !p.isAdmin);
  const [todos, tasks, sales] = await Promise.all([
    todayTodos(people, now),
    AdminTask.find({ kind: 'task', doneAt: { $exists: false }, userId: { $exists: false } }).sort({ dueAt: 1, createdAt: 1 }).limit(30).lean(),
    BillingEvent.aggregate<{ _id: string; total: number; n: number }>([
      { $match: { type: 'sale', isTest: { $ne: true }, receivedAt: { $gte: monthStart }, amount: { $gt: 0 } } },
      { $group: { _id: '$currency', total: { $sum: '$amount' }, n: { $sum: 1 } } },
    ]),
  ]);
  const steps = funnel(people);
  const signups = { now: users.filter((u) => u.createdAt >= monthStart).length, before: users.filter((u) => u.createdAt >= lastMonth && u.createdAt < monthStart).length };
  const issued = users.filter((u) => u.issued > 0).length;
  const paid = users.filter((u) => u.access === 'paid').length;
  const trial = users.filter((u) => u.access === 'trial').length;
  const offered = users.filter((u) => u.access === 'offered').length;
  const written = users.filter((u) => u.lastEmailAt).sort((a, b) => b.lastEmailAt!.getTime() - a.lastEmailAt!.getTime());
  // The step that loses the most people is where the work pays off
  const losses = steps.slice(1).map((s, i) => ({ from: steps[i], to: s, lost: steps[i].n - s.n }));
  const worst = losses.reduce((a, b) => (b.lost > a.lost ? b : a), losses[0]);

  return (
    <>
      <Title title="Aujourd’hui" subtitle={new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeZone: 'Africa/Casablanca' }).format(now)} />

      <Card title="À faire" hint={todos.length ? undefined : 'Rien d’urgent : tout est à jour.'}>
        {todos.length > 0 && (
          <ul className="divide-y divide-line">
            {todos.map((x) => (
              <li key={x.key}>
                <Link href={x.href} className="flex items-center gap-3 py-3 hover:text-primary-ink">
                  <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${x.tone === 'alert' ? 'bg-loss' : 'bg-primary'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{x.title}</span>
                    <span className="block text-sm text-muted">{x.detail}</span>
                  </span>
                  <span aria-hidden className="inline-block text-muted rtl:-scale-x-100">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {written.length > 0 && (
        <Card title="Messages envoyés" hint="Où en est chaque personne depuis ton dernier message.">
          <ul className="divide-y divide-line">
            {written.slice(0, 6).map((u) => (
              <li key={u.id}>
                <Link href={`/admin/users/${u.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-primary-ink">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{u.name || u.email}</span>
                    <span className="block text-sm text-profit">✓ {dateFr(u.lastEmailAt, true)}</span>
                  </span>
                  <Chip tone={u.issued ? 'good' : 'muted'}>{USER_STAGE_LABEL[u.stage]}</Chip>
                </Link>
              </li>
            ))}
          </ul>
          {written.length > 6 && (
            <Link href="/admin/users?mail=yes" className="mt-3 inline-block text-sm font-semibold text-primary-ink underline">
              Voir les {written.length}
            </Link>
          )}
        </Card>
      )}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Inscrits ce mois" value={String(signups.now)} hint={`${signups.before} le mois dernier`} />
        <Stat label="Ont facturé" value={pct(issued, users.length)} hint={`${issued} sur ${users.length}`} />
        <Stat label="Clients Pro payants" value={String(paid)} hint={`${trial} en essai · ${offered} offert${offered > 1 ? 's' : ''}`} />
        <Stat label="Ventes du mois" value={sales.length ? sales.map((s) => moneyFr(s.total, s._id)).join(' + ') : '0'} hint={`${sales.reduce((n, s) => n + s.n, 0)} vente(s) Gumroad, packs compris`} />
      </section>

      <Card title="De l’inscription au paiement" hint="Sans les comptes administrateurs.">
        <ol className="flex flex-col gap-3">
          {steps.map((s) => (
            <li key={s.label} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[200px_1fr_90px]">
              <span className="text-sm font-medium">{s.label}</span>
              <span className="tabular text-end text-sm sm:order-3">
                <strong>{s.n}</strong> <span className="text-muted">{pct(s.n, steps[0].n)}</span>
              </span>
              <span aria-hidden className="col-span-2 h-3 overflow-hidden rounded-full bg-line/60 sm:col-span-1">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${steps[0].n ? (s.n / steps[0].n) * 100 : 0}%` }} />
              </span>
            </li>
          ))}
        </ol>
        {worst && worst.lost > 0 && (
          <p className="mt-5 rounded-xl bg-primary-soft px-4 py-3 text-sm text-primary-ink">
            Le plus gros blocage : <strong>{worst.lost}</strong> {worst.lost > 1 ? 'personnes s’arrêtent' : 'personne s’arrête'} entre « {worst.from.label} » et « {worst.to.label} ».{' '}
            <Link href="/admin/users" className="font-semibold underline">
              Voir qui
            </Link>
          </p>
        )}
      </Card>

      <Card title="Mes tâches">
        <TaskForm placeholder="Ajouter une tâche" />
        {tasks.length > 0 && (
          <ul className="mt-4 divide-y divide-line">
            {tasks.map((x) => (
              <li key={String(x._id)} className="flex items-center justify-between gap-4 py-3">
                <span>
                  {x.text}
                  {x.dueAt && <span className={`block text-sm ${x.dueAt <= now ? 'font-semibold text-warn' : 'text-muted'}`}>Pour le {dateFr(x.dueAt)}</span>}
                </span>
                <TaskButtons id={String(x._id)} isTask />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
