export type AccountType = 'cash' | 'bank' | 'upi' | 'credit_card';

export type CategoryKind = 'income' | 'expense';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type ThemeMode = 'light' | 'dark';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number; // integer paise (can be negative, zero, or positive)
  archived?: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  colour: string;
  archived?: boolean;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // integer paise (> 0)
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  date: string; // local YYYY-MM-DD
  note: string;
  recurringId?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string; // YYYY-MM (start month of the budget period)
  limit: number; // integer paise (> 0)
}

export interface RecurringTemplate {
  type: TransactionType;
  amount: number; // integer paise (> 0)
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  note: string;
}

export interface RecurringRule {
  id: string;
  template: RecurringTemplate;
  frequency: RecurringFrequency;
  anchorDay: number; // 1..31
  nextDate: string; // local YYYY-MM-DD
  active: boolean;
}

export interface AppSettings {
  id: 'app';
  currency: string; // e.g., 'INR'
  currencySymbol: string; // e.g., '₹'
  monthStartDay: number; // 1..31
  theme: ThemeMode;
  onboardingCompleted: boolean;
  lastUsedAccountId?: string;
}

export type BudgetStatus = 'normal' | 'warning' | 'over';

export interface BudgetSummary {
  budget: Budget;
  category?: Category;
  spent: number; // integer paise
  remaining: number; // integer paise (can be negative)
  percentage: number; // 0..N
  status: BudgetStatus;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  settings: AppSettings;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

