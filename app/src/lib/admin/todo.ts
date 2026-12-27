import 'server-only';
import { AdminTask } from '@/models/AdminTask';
import { BillingEvent } from '@/models/BillingEvent';
import { Prospect } from '@/models/Prospect';
import { Review } from '@/models/Review';
import { Subscription } from '@/models/Subscription';
import { SystemEvent } from '@/models/SystemEvent';
import type { Person } from './people';
import { STAGE_LABEL, type ProspectStage } from './prospects';
import { USER_STAGE_LABEL, needsHelp } from './stages';

export type Todo = { key: string; tone: 'alert' | 'normal'; title: string; detail: string; href: string };
const DAY = 86_400_000;
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

/** What deserves the owner's time today, most urgent first. Computed from the data: nothing to tick by hand. */
export async function todayTodos(people: Person[], now = new Date()): Promise<Todo[]> {
  const [lastCron, mailErrors, reviews, sales, prospects, trials, tasks] = await Promise.all([
    SystemEvent.findOne({ kind: 'cron' }).sort({ at: -1 }).lean(),
    SystemEvent.countDocuments({ kind: 'email', ok: false, at: { $gte: new Date(now.getTime() - DAY) } }),
    Review.countDocuments({ status: 'pending' }),
    BillingEvent.countDocuments({ type: 'sale', isTest: { $ne: true }, processedAt: { $exists: false }, receivedAt: { $gte: new Date(now.getTime() - 30 * DAY) } }),
    Prospect.find({ nextAt: { $lte: now }, stage: { $nin: ['won', 'lost'] } }).sort({ nextAt: 1 }).limit(6).lean(),
    Subscription.find({ provider: 'trial', status: 'active', expiresAt: { $gt: now, $lte: new Date(now.getTime() + 3 * DAY) } }).select('userId expiresAt').lean(),
    AdminTask.find({ kind: 'task', doneAt: { $exists: false }, dueAt: { $lte: now }, userId: { $exists: true } }).sort({ dueAt: 1 }).limit(10).lean(),
  ]);
  const todos: Todo[] = [];
  // Before its first recorded run nothing is known: no false alarm on the day it is deployed
  if (lastCron && (!lastCron.ok || now.getTime() - lastCron.at.getTime() > 26 * 3_600_000))
    todos.push({ key: 'cron', tone: 'alert', title: 'La tâche quotidienne a un problème', detail: 'Relances, fins d’abonnement et e-mails de démarrage peuvent être en retard.', href: '/admin/health' });
  if (mailErrors) todos.push({ key: 'mail', tone: 'alert', title: `${plural(mailErrors, 'e-mail en échec', 'e-mails en échec')} depuis 24 h`, detail: 'Des utilisateurs attendent peut-être leur lien de confirmation.', href: '/admin/health' });
  if (sales) todos.push({ key: 'sales', tone: 'alert', title: plural(sales, 'vente à vérifier', 'ventes à vérifier'), detail: 'Un achat Gumroad n’a pas été traité jusqu’au bout.', href: '/admin/sales' });
  if (reviews) todos.push({ key: 'reviews', tone: 'normal', title: plural(reviews, 'avis à modérer', 'avis à modérer'), detail: 'Un avis publié aide les prochains visiteurs à choisir.', href: '/admin/reviews' });
  const known = new Map(people.map((p) => [p.id, p]));
  for (const t of tasks) todos.push({ key: String(t._id), tone: 'normal', title: t.text, detail: known.get(t.userId!)?.name ?? 'Utilisateur', href: `/admin/users/${t.userId}` });
  for (const s of trials) {
    const p = known.get(s.userId);
    if (p && !p.isAdmin) todos.push({ key: `trial-${p.id}`, tone: 'normal', title: `Essai Pro bientôt fini : ${p.name}`, detail: 'Demande ce qui lui a servi, avant la fin de l’essai.', href: `/admin/users/${p.id}` });
  }
  for (const p of people.filter((x) => !x.isAdmin && needsHelp(x, now)).slice(0, 6))
    todos.push({ key: `help-${p.id}`, tone: 'normal', title: `Aider ${p.name || p.email}`, detail: `${USER_STAGE_LABEL[p.stage]} · un message est prêt`, href: `/admin/users/${p.id}` });
  for (const p of prospects) todos.push({ key: String(p._id), tone: 'normal', title: p.stage === 'new' ? `Contacter ${p.name}` : p.stage === 'replied' ? `Répondre à ${p.name}` : `Relancer ${p.name}`, detail: `Prospect · ${STAGE_LABEL[p.stage as ProspectStage]}`, href: `/admin/prospects/${p._id}` });
  return todos;
}
