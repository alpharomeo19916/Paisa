import { Account, AppSettings, Category } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense categories
  { id: 'cat-food', name: 'Food', kind: 'expense', icon: 'utensils', colour: '#0D9488', isDefault: true },
  { id: 'cat-groceries', name: 'Groceries', kind: 'expense', icon: 'basket', colour: '#16A34A', isDefault: true },
  { id: 'cat-transport', name: 'Transport', kind: 'expense', icon: 'car', colour: '#0284C7', isDefault: true },
  { id: 'cat-rent', name: 'Rent', kind: 'expense', icon: 'home', colour: '#2563EB', isDefault: true },
  { id: 'cat-bills', name: 'Bills', kind: 'expense', icon: 'receipt', colour: '#D97706', isDefault: true },
  { id: 'cat-shopping', name: 'Shopping', kind: 'expense', icon: 'bag', colour: '#DB2777', isDefault: true },
  { id: 'cat-health', name: 'Health', kind: 'expense', icon: 'heart', colour: '#DC2626', isDefault: true },
  { id: 'cat-entertainment', name: 'Entertainment', kind: 'expense', icon: 'film', colour: '#7C3AED', isDefault: true },
  { id: 'cat-education', name: 'Education', kind: 'expense', icon: 'graduation', colour: '#4F46E5', isDefault: true },
  { id: 'cat-emi', name: 'EMI', kind: 'expense', icon: 'landmark', colour: '#EA580C', isDefault: true },
  { id: 'cat-other-exp', name: 'Other', kind: 'expense', icon: 'ellipsis', colour: '#475569', isDefault: true },

  // Income categories
  { id: 'cat-salary', name: 'Salary', kind: 'income', icon: 'wallet', colour: '#16A34A', isDefault: true },
  { id: 'cat-interest', name: 'Interest', kind: 'income', icon: 'trending', colour: '#0D9488', isDefault: true },
  { id: 'cat-other-inc', name: 'Other income', kind: 'income', icon: 'coins', colour: '#0284C7', isDefault: true },
];

export function createDefaultAccounts(nowIso: string = new Date().toISOString()): Account[] {
  return [
    {
      id: 'acc-bank',
      name: 'Primary Bank',
      type: 'bank',
      openingBalance: 0,
      createdAt: nowIso,
    },
    {
      id: 'acc-upi',
      name: 'UPI Wallet',
      type: 'upi',
      openingBalance: 0,
      createdAt: nowIso,
    },
    {
      id: 'acc-cash',
      name: 'Cash',
      type: 'cash',
      openingBalance: 0,
      createdAt: nowIso,
    },
  ];
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app',
  currency: 'INR',
  currencySymbol: '₹',
  monthStartDay: 1,
  theme: 'light',
  onboardingCompleted: false,
  lastUsedAccountId: 'acc-upi',
};
