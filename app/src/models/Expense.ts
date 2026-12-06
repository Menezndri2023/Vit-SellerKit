import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';
import { EXPENSE_CATEGORIES } from '@/lib/expense-categories';

/** Business expenses (ads, shipping, fees, stock…), to show the profit after all costs. */
const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: Date, required: true },
    label: { type: String, required: true, maxlength: 150 },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: 'other' },
    /** Amount paid, minor units of `currency` */
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, minlength: 3, maxlength: 3 },
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

schema.index({ userId: 1, date: -1 });

export type ExpenseDoc = InferSchemaType<typeof schema>;

export const Expense: Model<ExpenseDoc> = models.Expense ?? model('Expense', schema);
