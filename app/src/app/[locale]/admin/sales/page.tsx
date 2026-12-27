import { setRequestLocale } from 'next-intl/server';
import { Card, Chip, Title, dateFr, moneyFr } from '@/components/admin/ui';
import { Link } from '@/i18n/navigation';
import { connectDb, mongoClient } from '@/lib/db';
import { BillingEvent } from '@/models/BillingEvent';

const TYPE: Record<string, string> = { sale: 'Vente', refund: 'Remboursement', dispute: 'Litige', dispute_won: 'Litige gagné', cancellation: 'Annulation', subscription_ended: 'Abonnement terminé', subscription_updated: 'Abonnement modifié', subscription_restarted: 'Abonnement repris' };

export default async function AdminSales({ params }: PageProps<'/[locale]/admin/sales'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connectDb();
  const [events, products] = await Promise.all([
    BillingEvent.find().sort({ receivedAt: -1 }).limit(200).lean(),
    BillingEvent.aggregate<{ _id: { product: string | null; currency: string | null }; n: number; total: number }>([
      { $match: { type: 'sale', isTest: { $ne: true } } },
      { $group: { _id: { product: { $ifNull: ['$productName', '$productId'] }, currency: '$currency' }, n: { $sum: 1 }, total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
  ]);
  // A buyer often has a Margokit account under the same email: link to it
  const emails = [...new Set(events.map((e) => e.email?.toLowerCase()).filter((e): e is string => Boolean(e)))];
  const accounts = await mongoClient().db().collection('user').find({ email: { $in: emails } }).project<{ _id: unknown; email: string }>({ email: 1 }).toArray();
  const accountOf = new Map(accounts.map((u) => [u.email.toLowerCase(), String(u._id)]));

  return (
    <>
      <Title title="Ventes" subtitle="Packs et abonnements vendus sur Gumroad." />
      {events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-6 text-muted">Aucune vente pour l’instant. Chaque achat Gumroad apparaîtra ici tout seul.</p>
      ) : (
        <>
          {products.length > 0 && (
            <Card title="Par produit" hint="Depuis le début, hors ventes de test, avant remboursements et frais Gumroad.">
              <ul className="flex flex-col gap-2">
                {products.map((p) => (
                  <li key={`${p._id.product}-${p._id.currency}`} className="flex justify-between gap-4">
                    <span className="min-w-0 truncate">{p._id.product ?? 'Produit inconnu'}</span>
                    <span className="tabular shrink-0">
                      <span className="text-muted">{p.n} ×</span> <strong>{moneyFr(p.total, p._id.currency)}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {events.map((e) => {
              const userId = e.linkedUserId ?? accountOf.get(e.email?.toLowerCase() ?? '');
              return (
                <li key={String(e._id)} className="flex items-start justify-between gap-4 px-5 py-4">
                  <span className="min-w-0">
                    <strong className="block truncate">{e.productName ?? e.productId ?? 'Produit inconnu'}</strong>
                    <span className="block truncate text-sm text-muted">
                      {userId ? (
                        <Link href={`/admin/users/${userId}`} className="underline hover:text-ink">
                          {e.email ?? 'Voir le compte'}
                        </Link>
                      ) : (
                        [e.email, 'sans compte Margokit'].filter(Boolean).join(' · ')
                      )}
                    </span>
                    <span className="block text-xs text-muted">{[dateFr(e.receivedAt, true), e.country].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    {e.amount ? <strong className="tabular">{moneyFr(e.amount, e.currency)}</strong> : null}
                    <span className="flex gap-1.5">
                      {e.isTest && <Chip tone="warn">Test</Chip>}
                      {e.type === 'sale' && !e.isTest && !e.processedAt && <Chip tone="bad">À vérifier</Chip>}
                      <Chip tone={e.type === 'sale' ? 'good' : 'muted'}>{TYPE[e.type] ?? e.type}</Chip>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
