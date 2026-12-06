import { getTranslations, setRequestLocale } from 'next-intl/server';
import ExpenseForm from '@/components/expenses/ExpenseForm';
import { PageHeader } from '@/components/form/fields';
import { connectDb } from '@/lib/db';
import { isoDay, todayIn } from '@/lib/documents/service';
import { guessCountry } from '@/lib/geo';
import { documentDefaults } from '@/lib/profile-defaults';
import { requireUser } from '@/lib/session';
import { Product } from '@/models/Product';

export default async function NewExpensePage({ params, searchParams }: PageProps<'/[locale]/app/expenses/new'>) {
  const { locale } = await params;
  const added = (await searchParams).added;
  const addedKey = typeof added === 'string' ? added.slice(0, 20) : '';
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations('expenses');
  await connectDb();
  const [defaults, costed] = await Promise.all([documentDefaults(user.id, await guessCountry(locale)), Product.exists({ userId: user.id, unitCost: { $exists: true } })]);
  const today = isoDay(todayIn((user as { timeZone?: string }).timeZone));
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('newTitle')} subtitle={t('subtitle')} />
      {addedKey && (
        <p role="status" className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-medium text-primary-ink">
          {t('added')}
        </p>
      )}
      <ExpenseForm key={addedKey} initial={{}} defaults={{ currency: defaults.currency, today: today ?? new Date().toISOString().slice(0, 10), hasCostPrices: Boolean(costed) }} />
    </div>
  );
}
