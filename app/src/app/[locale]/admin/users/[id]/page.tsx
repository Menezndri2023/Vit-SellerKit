import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import UserActions from '@/components/admin/UserActions';
import { EmailUserForm, ResendVerification, TaskButtons, TaskForm } from '@/components/admin/forms';
import { Card, Chip, Title, dateFr, moneyFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { actionLabel } from '@/lib/admin/actions-label';
import { loadPeople } from '@/lib/admin/people';
import { USER_STAGE_LABEL, messageFor } from '@/lib/admin/stages';
import { connectDb } from '@/lib/db';
import { grantsAccess } from '@/lib/plan';
import { siteUrl } from '@/lib/site-url';
import { AdminTask } from '@/models/AdminTask';
import { AuditLog } from '@/models/AuditLog';
import { BillingEvent } from '@/models/BillingEvent';
import { Subscription } from '@/models/Subscription';

const LANG = { fr: 'français', en: 'anglais', ar: 'arabe' };
const STATUS: Record<string, string> = { active: 'actif', cancelled: 'annulé, encore valable', expired: 'terminé', refunded: 'remboursé', revoked: 'retiré' };

export default async function AdminUser({ params }: PageProps<'/[locale]/admin/users/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!/^[0-9a-f]{24}$/.test(id)) notFound();
  await connectDb();
  const [p] = await loadPeople([id]);
  if (!p) notFound();
  const [subs, sales, log, tasks, sent, site] = await Promise.all([
    Subscription.find({ userId: id }).sort({ createdAt: -1 }).lean(),
    BillingEvent.find({ $or: [{ linkedUserId: id }, { email: p.email }] }).sort({ receivedAt: -1 }).limit(20).select('type productName amount currency receivedAt isTest').lean(),
    AuditLog.find({ userId: id }).sort({ at: -1 }).limit(20).lean(),
    AdminTask.find({ userId: id, doneAt: { $exists: false } }).sort({ dueAt: 1, createdAt: -1 }).lean(),
    AuditLog.find({ userId: id, action: { $in: ['admin.email', 'admin.verification', 'auto.email'] } }).sort({ at: -1 }).limit(20).lean(),
    siteUrl(),
  ]);
  const message = messageFor(p.stage, p.lang, p.name, site);
  const steps = [
    { label: 'E-mail confirmé', done: p.verified },
    { label: 'Entreprise renseignée', done: p.hasProfile },
    { label: `Clients enregistrés : ${p.clients}`, done: p.clients > 0 },
    { label: `Brouillons : ${p.drafts}`, done: p.drafts + p.issued > 0 },
    { label: `Documents émis : ${p.issued}`, done: p.issued > 0 },
  ];

  return (
    <>
      <Link href="/admin/users" className="text-sm text-muted hover:text-ink">
        ← Utilisateurs
      </Link>
      <Title title={p.name || p.email} subtitle={p.email}>
        <Chip tone={p.issued ? 'good' : 'warn'}>{USER_STAGE_LABEL[p.stage]}</Chip>
      </Title>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Son parcours" hint={`Inscrit le ${dateFr(p.createdAt)} · ${p.lastSeenAt ? `vu le ${dateFr(p.lastSeenAt)}` : 'pas revenu récemment'} · ${LANG[p.lang]}${p.country ? ` · ${new Intl.DisplayNames(['fr'], { type: 'region' }).of(p.country)}` : ''}`}>
          <ul className="flex flex-col gap-2.5">
            {steps.map((s) => (
              <li key={s.label} className={`flex items-center gap-3 ${s.done ? '' : 'text-muted'}`}>
                <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${s.done ? 'bg-primary text-on-primary' : 'bg-line text-muted'}`}>{s.done ? '✓' : ''}</span>
                {s.label}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">Tu vois où il en est, jamais le contenu de ses factures.</p>
        </Card>

        <Card title="Accès Pro">
          {subs.length === 0 ? (
            <p className="text-sm text-muted">Plan gratuit.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {subs.map((s) => (
                <li key={String(s._id)} className={grantsAccess(s) ? 'font-medium' : 'text-muted'}>
                  {s.provider}/{s.plan} · {s.expiresAt ? `Jusqu’au ${dateFr(s.expiresAt)}` : s.plan === 'monthly' || s.plan === 'annual' ? 'Renouvelé' : 'À vie'} · {STATUS[s.status ?? 'active']}
                </li>
              ))}
            </ul>
          )}
          <p className="mb-2 mt-5 text-sm font-medium">Offrir ou prolonger</p>
          <UserActions userId={id} isPro={p.access !== 'free'} />
          {sales.length > 0 && (
            <>
              <p className="mb-2 mt-5 text-sm font-medium">Achats</p>
              <ul className="flex flex-col gap-1 text-sm text-muted">
                {sales.map((s) => (
                  <li key={String(s._id)}>
                    {dateFr(s.receivedAt)} · {s.productName ?? s.type} {s.amount ? `· ${moneyFr(s.amount, s.currency)}` : ''} {s.isTest ? '(test)' : ''}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Card title="Lui écrire" hint={p.stage === 'unverified' ? 'Son e-mail n’est pas confirmé : il ne peut pas encore se connecter.' : p.optOut ? undefined : sent.length ? 'Ses réponses arrivent dans ta boîte e-mail.' : `Message préparé en ${LANG[p.lang]} selon son étape. Relis-le, adapte-le, puis envoie : sa réponse arrive dans ta boîte.`}>
        {sent.length > 0 && (
          <ul className="mb-5 flex flex-col gap-2" aria-label="Messages envoyés">
            {sent.map((m) => (
              <li key={String(m._id)} className="rounded-xl bg-primary-soft px-4 py-3 text-sm">
                <p className="font-semibold text-primary-ink">✓ Envoyé {m.action === 'auto.email' ? 'automatiquement ' : ''}le {dateFr(m.at, true)}</p>
                <p dir="auto">{m.action === 'admin.verification' ? 'E-mail de confirmation' : String(m.details?.subject ?? '')}</p>
                {typeof m.details?.body === 'string' && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-muted">Relire le message</summary>
                    <p dir="auto" className="mt-2 whitespace-pre-line">{m.details.body}</p>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
        {p.stage === 'unverified' ? (
          <ResendVerification userId={id} again={sent.length > 0} />
        ) : p.optOut ? (
          <p className="text-sm text-muted">Cette personne a refusé nos e-mails : on ne lui écrit pas.</p>
        ) : sent.length > 0 ? (
          // Already written to: a second message is a deliberate choice, and starts empty
          <details key={sent.length}>
            <summary className="cursor-pointer text-sm font-semibold text-primary-ink">Écrire un autre message</summary>
            <div className="mt-4">
              <EmailUserForm userId={id} subject="" body="" />
            </div>
          </details>
        ) : (
          <EmailUserForm userId={id} subject={message?.subject ?? ''} body={message?.body ?? ''} />
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Notes et rappels">
          <TaskForm userId={id} placeholder="Une note, avec une date pour un rappel" />
          <ul className="mt-3 divide-y divide-line">
            {tasks.map((x) => (
              <li key={String(x._id)} className="flex items-start justify-between gap-4 py-3">
                <span>
                  {x.text}
                  <span className="block text-xs text-muted">{x.dueAt ? `Rappel le ${dateFr(x.dueAt)}` : dateFr(x.createdAt)}</span>
                </span>
                <TaskButtons id={String(x._id)} isTask={x.kind === 'task'} />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Dernières actions">
          {log.length === 0 ? (
            <p className="text-sm text-muted">Aucune action pour l’instant.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {log.map((l) => (
                <li key={String(l._id)} className="flex justify-between gap-4">
                  <span>{actionLabel(l.action)}</span>
                  <span className="shrink-0 text-muted">{dateFr(l.at, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
