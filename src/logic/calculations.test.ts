import { describe, expect, it } from 'vitest';
import {
  calculateAccountBalance,
  calculateAllAccountBalances,
  calculateBudgetStatus,
  calculateBudgetSummaries,
  calculatePeriodTotals,
  calculateSafeToSpendPerDay,
  calculateTotalBalance,
  groupTransactionsByDate,
} from './calculations';
import { validateBackupJson } from './validation';
import { getPeriodForDate, getPeriodRange } from '../utils/date';
import { formatPaise, parseRupeesToPaise } from '../utils/money';
import { Account, Budget, Category, Transaction } from '../types';

const sampleAccounts: Account[] = [
  { id: 'bank-1', name: 'HDFC Bank', type: 'bank', openingBalance: 500000, createdAt: '2026-01-01T00:00:00Z' }, // ₹5,000
  { id: 'cash-1', name: 'Cash', type: 'cash', openingBalance: 100000, createdAt: '2026-01-01T00:00:00Z' }, // ₹1,000
  { id: 'cc-1', name: 'Credit Card', type: 'credit_card', openingBalance: -200000, createdAt: '2026-01-01T00:00:00Z' }, // -₹2,000
];

const sampleCategories: Category[] = [
  { id: 'food', name: 'Food', kind: 'expense', icon: 'utensils', colour: '#0D9488' },
  { id: 'rent', name: 'Rent', kind: 'expense', icon: 'home', colour: '#2563EB' },
  { id: 'salary', name: 'Salary', kind: 'income', icon: 'wallet', colour: '#16A34A' },
];

const sampleTransactions: Transaction[] = [
  {
    id: 't1',
    type: 'income',
    amount: 1000000, // ₹10,000
    accountId: 'bank-1',
    categoryId: 'salary',
    date: '2026-11-05',
    note: 'Monthly salary',
    createdAt: '2026-11-05T09:00:00Z',
    updatedAt: '2026-11-05T09:00:00Z',
  },
  {
    id: 't2',
    type: 'expense',
    amount: 250000, // ₹2,500
    accountId: 'bank-1',
    categoryId: 'rent',
    date: '2026-11-06',
    note: 'Rent',
    createdAt: '2026-11-06T10:00:00Z',
    updatedAt: '2026-11-06T10:00:00Z',
  },
  {
    id: 't3',
    type: 'transfer',
    amount: 150000, // ₹1,500 bank -> cc
    accountId: 'bank-1',
    toAccountId: 'cc-1',
    date: '2026-11-07',
    note: 'Card bill',
    createdAt: '2026-11-07T11:00:00Z',
    updatedAt: '2026-11-07T11:00:00Z',
  },
  {
    id: 't4',
    type: 'expense',
    amount: 85050, // ₹850.50
    accountId: 'cash-1',
    categoryId: 'food',
    date: '2026-11-10',
    note: 'Dinner',
    createdAt: '2026-11-10T20:00:00Z',
    updatedAt: '2026-11-10T20:00:00Z',
  },
];

describe('Money formatting & parsing (integer paise + Indian grouping)', () => {
  it('formats paise with Indian digit grouping', () => {
    expect(formatPaise(12345650)).toBe('₹1,23,456.50');
    expect(formatPaise(-12345650)).toBe('-₹1,23,456.50');
    expect(formatPaise(1050, { showSign: 'always' })).toBe('+₹10.50');
    expect(formatPaise(0)).toBe('₹0.00');
  });

  it('parses rupee inputs cleanly to integer paise', () => {
    expect(parseRupeesToPaise('10.50')).toBe(1050);
    expect(parseRupeesToPaise('1,23,456.50')).toBe(12345650);
    expect(parseRupeesToPaise('-250')).toBe(-25000);
    expect(parseRupeesToPaise('10.123')).toBeNull();
    expect(parseRupeesToPaise('abc')).toBeNull();
  });

  it('formats and parses USD and EUR currency symbols accurately', () => {
    expect(formatPaise(0, { currencySymbol: '$' })).toBe('$0.00');
    expect(formatPaise(2500, { currencySymbol: '$', showSign: 'always' })).toBe('+$25.00');
    expect(formatPaise(-2500, { currencySymbol: '€' })).toBe('-€25.00');
    expect(parseRupeesToPaise('$250.50')).toBe(25050);
    expect(parseRupeesToPaise('€1,200.00')).toBe(120000);
  });
});

describe('Account balances & transfers', () => {
  it('computes individual and total account balances accurately', () => {
    const balances = calculateAllAccountBalances(sampleAccounts, sampleTransactions);
    // bank-1: 500000 + 1000000 - 250000 - 150000 = 1100000
    expect(balances['bank-1']).toBe(1100000);
    expect(calculateAccountBalance(sampleAccounts[0], sampleTransactions)).toBe(1100000);
    // cash-1: 100000 - 85050 = 14950
    expect(balances['cash-1']).toBe(14950);
    // cc-1: -200000 + 150000 = -50000
    expect(balances['cc-1']).toBe(-50000);
    // total: 1100000 + 14950 - 50000 = 1064950
    expect(calculateTotalBalance(sampleAccounts, sampleTransactions)).toBe(1064950);
  });

  it('excludes transfers from period income and expense totals', () => {
    const totals = calculatePeriodTotals(sampleTransactions, '2026-11', 1);
    expect(totals.income).toBe(1000000);
    expect(totals.expense).toBe(250000 + 85050);
    expect(totals.net).toBe(1000000 - (250000 + 85050));
  });
});

describe('Custom month start day periods', () => {
  it('computes exact start/end dates when monthStartDay is 5', () => {
    const range = getPeriodRange('2026-11', 5);
    expect(range.startDate).toBe('2026-11-05');
    expect(range.endDate).toBe('2026-12-04');

    expect(getPeriodForDate('2026-11-04', 5)).toBe('2026-10');
    expect(getPeriodForDate('2026-11-05', 5)).toBe('2026-11');
  });

  it('clamps monthStartDay=31 to last day of shorter months', () => {
    const janRange = getPeriodRange('2026-01', 31);
    expect(janRange.startDate).toBe('2026-01-31');
    expect(janRange.endDate).toBe('2026-02-27'); // Feb starts Feb 28

    const febRange = getPeriodRange('2026-02', 31);
    expect(febRange.startDate).toBe('2026-02-28');
    expect(febRange.endDate).toBe('2026-03-30'); // Mar starts Mar 31

    expect(getPeriodForDate('2026-02-27', 31)).toBe('2026-01');
    expect(getPeriodForDate('2026-02-28', 31)).toBe('2026-02');
  });
});

describe('Budgets & Safe-to-Spend per day', () => {
  it('classifies budget status thresholds accurately', () => {
    expect(calculateBudgetStatus(7999, 10000)).toBe('normal');
    expect(calculateBudgetStatus(8000, 10000)).toBe('warning'); // 80% inclusive
    expect(calculateBudgetStatus(10000, 10000)).toBe('warning'); // 100% inclusive
    expect(calculateBudgetStatus(10001, 10000)).toBe('over'); // > 100%
  });

  it('calculates safe-to-spend per day only for current period and counts today', () => {
    const budgets: Budget[] = [
      { id: 'b1', categoryId: 'food', month: '2026-11', limit: 300000 }, // ₹3,000
      { id: 'b2', categoryId: 'rent', month: '2026-11', limit: 250000 }, // ₹2,500
    ];
    // Nov 27..30 has 4 days left counting today (27, 28, 29, 30)
    const result = calculateSafeToSpendPerDay(
      budgets,
      sampleTransactions,
      sampleCategories,
      '2026-11',
      1,
      '2026-11-27'
    );
    expect(result.isCurrentPeriod).toBe(true);
    expect(result.hasBudgets).toBe(true);
    expect(result.daysLeft).toBe(4);
    // Remaining: (300000 - 85050) + (250000 - 250000) = 214950
    expect(result.totalRemaining).toBe(214950);
    // 214950 / 4 = 53737.5 -> 53738
    expect(result.perDay).toBe(53738);

    // Non-current period returns isCurrentPeriod=false
    const pastResult = calculateSafeToSpendPerDay(
      budgets,
      sampleTransactions,
      sampleCategories,
      '2026-10',
      1,
      '2026-11-27'
    );
    expect(pastResult.isCurrentPeriod).toBe(false);
  });

  it('clamps safe-to-spend to zero when over budget across all categories', () => {
    const budgets: Budget[] = [
      { id: 'b1', categoryId: 'food', month: '2026-11', limit: 50000 }, // ₹500 limit, spent ₹850.50
    ];
    const summaries = calculateBudgetSummaries(
      budgets,
      sampleTransactions,
      sampleCategories,
      '2026-11',
      1
    );
    expect(summaries[0].status).toBe('over');
    expect(summaries[0].remaining).toBe(-35050);

    const safe = calculateSafeToSpendPerDay(
      budgets,
      sampleTransactions,
      sampleCategories,
      '2026-11',
      1,
      '2026-11-27'
    );
    expect(safe.perDay).toBe(0);
  });
});

describe('Transaction grouping & backup validation', () => {
  it('groups transactions by date with daily income/expense excluding transfers', () => {
    const groups = groupTransactionsByDate(sampleTransactions);
    expect(groups.map((g) => g.date)).toEqual([
      '2026-11-10',
      '2026-11-07',
      '2026-11-06',
      '2026-11-05',
    ]);
    // Transfer day has 0 income and 0 expense
    expect(groups[1].income).toBe(0);
    expect(groups[1].expense).toBe(0);
    expect(groups[1].net).toBe(0);
  });

  it('rejects malformed or referentially broken backup files', () => {
    expect(validateBackupJson('not json').ok).toBe(false);
    const brokenRef = JSON.stringify({
      version: 1,
      exportedAt: '2026-11-27T00:00:00Z',
      accounts: [{ id: 'a1', name: 'Bank', type: 'bank', openingBalance: 0, createdAt: '2026-01-01' }],
      categories: [{ id: 'c1', name: 'Food', kind: 'expense', icon: 'utensils', colour: '#0D9488' }],
      transactions: [
        {
          id: 'tx1',
          type: 'expense',
          amount: 1000,
          accountId: 'missing-acc',
          categoryId: 'c1',
          date: '2026-11-01',
          note: '',
          createdAt: '2026-11-01',
          updatedAt: '2026-11-01',
        },
      ],
      budgets: [],
      recurringRules: [],
      settings: {
        id: 'app',
        currency: 'INR',
        currencySymbol: '₹',
        monthStartDay: 1,
        theme: 'light',
        onboardingCompleted: true,
      },
    });
    expect(validateBackupJson(brokenRef).ok).toBe(false);
  });
});
