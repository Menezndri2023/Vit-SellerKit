import { isValidObjectId } from 'mongoose';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ExpenseForm from '@/components/expenses/ExpenseForm';
import { PageHeader } from '@/components/form/fields';
import { connectDb } from '@/lib/db';
import { isoDay } from '@/lib/documents/service';
import { requireUser } from '@/lib/session';
import { Expense } from '@/models/Expense';
import { Product } from '@/models/Product';

export default async function EditExpensePage({ params }: PageProps<'/[locale]/app/expenses/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  if (!isValidObjectId(id)) notFound();
  await connectDb();
  const [e, costed] = await Promise.all([Expense.findOne({ _id: id, userId: user.id }).lean(), Product.exists({ userId: user.id, unitCost: { $exists: true } })]);
  if (!e) notFound();
  const t = await getTranslations('expenses');
  const date = isoDay(e.date) ?? '';
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('editTitle')} subtitle={e.label} />
      <ExpenseForm
        initial={{ _id: String(e._id), date, label: e.label, category: e.category ?? 'other', amount: e.amount, currency: e.currency, notes: e.notes ?? undefined }}
        defaults={{ currency: e.currency, today: date, hasCostPrices: Boolean(costed) }}
      />
    </div>
  );
}
