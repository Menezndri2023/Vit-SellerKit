/**
 * Expense categories. "stock" = goods bought for resale: only when products have no cost
 * price, otherwise the same purchase would be counted twice.
 */
export const EXPENSE_CATEGORIES = ['ads', 'shipping', 'fees', 'stock', 'software', 'equipment', 'rent', 'staff', 'taxes', 'other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
