import { Account, Budget, RecurringRule, Transaction } from '../types';
import {
  addMonthsToPeriod,
  clampDay,
  formatLocalDate,
  getPeriodForDate,
  getTodayLocal,
  parseLocalDate,
} from '../utils/date';

export interface SampleDataset {
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
}

/**
 * Generates realistic Indian sample data over the last three months relative to today.
 * All IDs use the `sample-` prefix so sample data can be cleanly removed later.
 */
export function buildSampleDataset(
  monthStartDay: number = 1,
  todayYmd: string = getTodayLocal()
): SampleDataset {
  const nowIso = new Date().toISOString();
  const { year: todayY, month: todayM, day: todayD } = parseLocalDate(todayYmd);

  const accounts: Account[] = [
    {
      id: 'sample-acc-hdfc',
      name: 'HDFC Savings',
      type: 'bank',
      openingBalance: 4520000, // ₹45,200.00
      createdAt: nowIso,
    },
    {
      id: 'sample-acc-upi',
      name: 'GPay / UPI',
      type: 'upi',
      openingBalance: 640000, // ₹6,400.00
      createdAt: nowIso,
    },
    {
      id: 'sample-acc-cash',
      name: 'Cash Wallet',
      type: 'cash',
      openingBalance: 950000, // ₹9,500.00
      createdAt: nowIso,
    },
    {
      id: 'sample-acc-cc',
      name: 'ICICI Credit Card',
      type: 'credit_card',
      openingBalance: -845000, // -₹8,450.00
      createdAt: nowIso,
    },
  ];

  const currentPeriod = getPeriodForDate(todayYmd, monthStartDay);
  const prevPeriod1 = addMonthsToPeriod(currentPeriod, -1);
  const prevPeriod2 = addMonthsToPeriod(currentPeriod, -2);

  const budgets: Budget[] = [
    // Current period budgets
    { id: `sample-b-food-${currentPeriod}`, categoryId: 'cat-food', month: currentPeriod, limit: 800000 },
    { id: `sample-b-groceries-${currentPeriod}`, categoryId: 'cat-groceries', month: currentPeriod, limit: 650000 },
    { id: `sample-b-transport-${currentPeriod}`, categoryId: 'cat-transport', month: currentPeriod, limit: 350000 },
    { id: `sample-b-rent-${currentPeriod}`, categoryId: 'cat-rent', month: currentPeriod, limit: 1850000 },
    { id: `sample-b-bills-${currentPeriod}`, categoryId: 'cat-bills', month: currentPeriod, limit: 400000 },
    { id: `sample-b-shopping-${currentPeriod}`, categoryId: 'cat-shopping', month: currentPeriod, limit: 500000 },
    { id: `sample-b-health-${currentPeriod}`, categoryId: 'cat-health', month: currentPeriod, limit: 250000 },
    // Previous period budgets
    { id: `sample-b-food-${prevPeriod1}`, categoryId: 'cat-food', month: prevPeriod1, limit: 800000 },
    { id: `sample-b-groceries-${prevPeriod1}`, categoryId: 'cat-groceries', month: prevPeriod1, limit: 650000 },
    { id: `sample-b-rent-${prevPeriod1}`, categoryId: 'cat-rent', month: prevPeriod1, limit: 1850000 },
  ];

  const transactions: Transaction[] = [];
  let txCounter = 1;

  const pushTx = (
    date: string,
    type: Transaction['type'],
    amountPaise: number,
    accountId: string,
    categoryId: string | undefined,
    note: string,
    toAccountId?: string
  ) => {
    if (date > todayYmd) return; // Never generate future transactions in sample history
    transactions.push({
      id: `sample-tx-${txCounter++}`,
      type,
      amount: amountPaise,
      accountId,
      toAccountId,
      categoryId,
      date,
      note,
      isSample: true,
      createdAt: `${date}T12:00:00.000Z`,
      updatedAt: `${date}T12:00:00.000Z`,
    });
  };

  // Build transactions for 2 months ago, 1 month ago, and current calendar month
  const monthsOffsets = [-2, -1, 0];
  for (const offset of monthsOffsets) {
    let y = todayY;
    let m = todayM + offset;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }

    const d = (day: number) => formatLocalDate(y, m, clampDay(y, m, day));

    pushTx(d(1), 'income', 8500000, 'sample-acc-hdfc', 'cat-salary', 'Monthly Salary');
    pushTx(d(2), 'expense', 1850000, 'sample-acc-hdfc', 'cat-rent', 'Apartment Rent');
    pushTx(d(3), 'transfer', 1000000, 'sample-acc-hdfc', undefined, 'UPI top-up', 'sample-acc-upi');
    pushTx(d(4), 'expense', 245000, 'sample-acc-upi', 'cat-groceries', 'BigBasket Weekly Groceries');
    pushTx(d(5), 'expense', 640000, 'sample-acc-hdfc', 'cat-emi', 'Bike EMI');
    pushTx(d(6), 'expense', 148000, 'sample-acc-upi', 'cat-bills', 'BESCOM Electricity Bill');
    pushTx(d(7), 'expense', 99900, 'sample-acc-cc', 'cat-bills', 'Airtel Fiber Broadband');
    pushTx(d(8), 'expense', 42000, 'sample-acc-upi', 'cat-food', 'Darshini Breakfast & Coffee');
    pushTx(d(10), 'expense', 165000, 'sample-acc-upi', 'cat-groceries', 'Fresh Produce & Dairy');
    pushTx(d(11), 'expense', 78000, 'sample-acc-upi', 'cat-transport', 'Namma Metro & Auto');
    pushTx(d(13), 'expense', 124550, 'sample-acc-cc', 'cat-food', 'Team Lunch at MTR');
    pushTx(d(15), 'income', 42500, 'sample-acc-hdfc', 'cat-interest', 'Savings Account Interest');
    pushTx(d(16), 'expense', 320000, 'sample-acc-cc', 'cat-shopping', 'Running Shoes');
    pushTx(d(18), 'expense', 85000, 'sample-acc-cash', 'cat-health', 'Apollo Pharmacy');
    pushTx(d(20), 'expense', 115000, 'sample-acc-upi', 'cat-entertainment', 'PVR IMAX Weekend');
    pushTx(d(22), 'expense', 192000, 'sample-acc-upi', 'cat-groceries', 'DMart Monthly Staples');
    pushTx(d(24), 'transfer', 750000, 'sample-acc-hdfc', undefined, 'Credit Card Bill Payment', 'sample-acc-cc');
    pushTx(d(25), 'expense', 68500, 'sample-acc-upi', 'cat-food', 'Swiggy Dinner');
    pushTx(d(26), 'expense', 149000, 'sample-acc-cash', 'cat-transport', 'Petrol Refill');

    if (offset === 0 && todayD >= 27) {
      pushTx(todayYmd, 'expense', 28000, 'sample-acc-upi', 'cat-food', 'Filter Coffee & Snacks');
    }
  }

  // Upcoming recurring rules (set nextDate in next month so they don't immediately re-fire)
  let nextY = todayY;
  let nextM = todayM + 1;
  if (nextM > 12) {
    nextM = 1;
    nextY += 1;
  }

  const recurringRules: RecurringRule[] = [
    {
      id: 'sample-rec-salary',
      template: {
        type: 'income',
        amount: 8500000,
        accountId: 'sample-acc-hdfc',
        categoryId: 'cat-salary',
        note: 'Monthly Salary',
      },
      frequency: 'monthly',
      anchorDay: 1,
      nextDate: formatLocalDate(nextY, nextM, 1),
      active: true,
    },
    {
      id: 'sample-rec-rent',
      template: {
        type: 'expense',
        amount: 1850000,
        accountId: 'sample-acc-hdfc',
        categoryId: 'cat-rent',
        note: 'Apartment Rent',
      },
      frequency: 'monthly',
      anchorDay: 2,
      nextDate: formatLocalDate(nextY, nextM, 2),
      active: true,
    },
    {
      id: 'sample-rec-broadband',
      template: {
        type: 'expense',
        amount: 99900,
        accountId: 'sample-acc-cc',
        categoryId: 'cat-bills',
        note: 'Airtel Fiber Broadband',
      },
      frequency: 'monthly',
      anchorDay: 7,
      nextDate: formatLocalDate(nextY, nextM, 7),
      active: true,
    },
  ];

  // Ensure prevPeriod2 reference doesn't complain if unused
  void prevPeriod2;

  return { accounts, transactions, budgets, recurringRules };
}
