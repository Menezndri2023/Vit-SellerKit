'use server';

import { isValidObjectId } from 'mongoose';
import { refresh } from 'next/cache';
import { redirect } from '@/i18n/navigation';
import { connectDb } from '@/lib/db';
import { fieldErrors, formToObject, type FormState } from '@/lib/forms';
import { actionUser } from '@/lib/session';
import { expenseSchema } from '@/lib/validation';
import { Expense } from '@/models/Expense';

export async function saveExpense(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await actionUser();
  const id = String(form.get('id') ?? '');
  const locale = String(form.get('locale') ?? 'en');
  const again = form.get('again') === '1';
  const parsed = expenseSchema.safeParse(formToObject(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  await connectDb();
  if (id) {
    if (!isValidObjectId(id)) return { errors: { _form: 'notFound' } };
    const { notes, ...rest } = parsed.data;
    const update = notes === undefined ? { $set: rest, $unset: { notes: 1 } } : { $set: { ...rest, notes } };
    const res = await Expense.updateOne({ _id: id, userId: user.id }, update, { runValidators: true });
    if (res.matchedCount === 0) return { errors: { _form: 'notFound' } };
  } else {
    await Expense.create({ ...parsed.data, userId: user.id });
  }
  const year = parsed.data.date.getUTCFullYear();
  // A new URL each time: the form remounts empty and the page confirms the save
  redirect({ href: again ? { pathname: '/app/expenses/new', query: { added: String(Date.now()) } } : { pathname: '/app/expenses', query: { year: String(year) } }, locale });
  return { ok: true };
}

export async function deleteExpense(id: string, locale: string): Promise<void> {
  const user = await actionUser();
  if (!isValidObjectId(id)) return;
  await connectDb();
  await Expense.deleteOne({ _id: id, userId: user.id });
  refresh();
  redirect({ href: '/app/expenses', locale });
}
