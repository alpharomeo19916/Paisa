import Dexie, { type Table } from 'dexie';
import {
  Account,
  AppSettings,
  Budget,
  Category,
  RecurringRule,
  Transaction,
} from '../types';

export class BudgetManagerDB extends Dexie {
  accounts!: Table<Account, string>;
  categories!: Table<Category, string>;
  transactions!: Table<Transaction, string>;
  budgets!: Table<Budget, string>;
  recurringRules!: Table<RecurringRule, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('budget-manager-db');
    this.version(1).stores({
      accounts: 'id, type, archived',
      categories: 'id, kind, archived',
      transactions: 'id, type, accountId, toAccountId, categoryId, date, recurringId',
      budgets: 'id, categoryId, month, [categoryId+month]',
      recurringRules: 'id, active, nextDate',
      settings: 'id',
    });
  }
}

export const db = new BudgetManagerDB();
