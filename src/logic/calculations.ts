import {
  Account,
  Budget,
  BudgetStatus,
  BudgetSummary,
  Category,
  Transaction,
} from '../types';
import {
  addMonthsToPeriod,
  formatMonthShort,
  getDaysLeftInPeriod,
  getPeriodForDate,
  getPeriodRange,
} from '../utils/date';

export function calculateAccountBalance(account: Account, transactions: Transaction[]): number {
  let balance = account.openingBalance;
  for (const tx of transactions) {
    if (tx.type === 'income' && tx.accountId === account.id) {
      balance += tx.amount;
    } else if (tx.type === 'expense' && tx.accountId === account.id) {
      balance -= tx.amount;
    } else if (tx.type === 'transfer') {
      if (tx.accountId === account.id) {
        balance -= tx.amount;
      }
      if (tx.toAccountId === account.id) {
        balance += tx.amount;
      }
    }
  }
  return balance;
}

export function calculateAllAccountBalances(
  accounts: Account[],
  transactions: Transaction[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const acc of accounts) {
    balances[acc.id] = acc.openingBalance;
  }
  for (const tx of transactions) {
    if (tx.type === 'income') {
      if (balances[tx.accountId] !== undefined) {
        balances[tx.accountId] += tx.amount;
      }
    } else if (tx.type === 'expense') {
      if (balances[tx.accountId] !== undefined) {
        balances[tx.accountId] -= tx.amount;
      }
    } else if (tx.type === 'transfer') {
      if (balances[tx.accountId] !== undefined) {
        balances[tx.accountId] -= tx.amount;
      }
      if (tx.toAccountId && balances[tx.toAccountId] !== undefined) {
        balances[tx.toAccountId] += tx.amount;
      }
    }
  }
  return balances;
}

export function calculateTotalBalance(accounts: Account[], transactions: Transaction[]): number {
  const balances = calculateAllAccountBalances(accounts, transactions);
  return Object.values(balances).reduce((sum, val) => sum + val, 0);
}

export interface PeriodTotals {
  income: number;
  expense: number;
  net: number;
}

export function filterTransactionsInRange(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): Transaction[] {
  return transactions.filter((tx) => tx.date >= startDate && tx.date <= endDate);
}

export function calculatePeriodTotals(
  transactions: Transaction[],
  periodMonth: string,
  monthStartDay: number
): PeriodTotals {
  const range = getPeriodRange(periodMonth, monthStartDay);
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (tx.date < range.startDate || tx.date > range.endDate) continue;
    if (tx.type === 'income') {
      income += tx.amount;
    } else if (tx.type === 'expense') {
      expense += tx.amount;
    }
    // Transfers never count as income or expense
  }

  return {
    income,
    expense,
    net: income - expense,
  };
}

export function calculateBudgetStatus(spent: number, limit: number): BudgetStatus {
  if (limit <= 0) return spent > 0 ? 'over' : 'normal';
  const ratio = spent / limit;
  if (ratio > 1) return 'over';
  if (ratio >= 0.8) return 'warning';
  return 'normal';
}

export function calculateBudgetSummaries(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  periodMonth: string,
  monthStartDay: number
): BudgetSummary[] {
  const range = getPeriodRange(periodMonth, monthStartDay);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (
      tx.type === 'expense' &&
      tx.categoryId &&
      tx.date >= range.startDate &&
      tx.date <= range.endDate
    ) {
      spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount);
    }
  }

  const periodBudgets = budgets.filter((b) => b.month === periodMonth);

  return periodBudgets
    .map((budget) => {
      const category = categoryMap.get(budget.categoryId);
      const spent = spentByCategory.get(budget.categoryId) ?? 0;
      const remaining = budget.limit - spent;
      const percentage = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
      const status = calculateBudgetStatus(spent, budget.limit);
      return {
        budget,
        category,
        spent,
        remaining,
        percentage,
        status,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export interface SafeToSpendResult {
  isCurrentPeriod: boolean;
  hasBudgets: boolean;
  totalLimit: number;
  totalSpentInBudgets: number;
  totalRemaining: number;
  daysLeft: number;
  perDay: number;
}

export function calculateSafeToSpendPerDay(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  selectedPeriod: string,
  monthStartDay: number,
  todayYmd: string
): SafeToSpendResult {
  const currentPeriod = getPeriodForDate(todayYmd, monthStartDay);
  const isCurrentPeriod = selectedPeriod === currentPeriod;
  const periodBudgets = budgets.filter((b) => b.month === selectedPeriod);

  if (!isCurrentPeriod) {
    return {
      isCurrentPeriod: false,
      hasBudgets: periodBudgets.length > 0,
      totalLimit: 0,
      totalSpentInBudgets: 0,
      totalRemaining: 0,
      daysLeft: 0,
      perDay: 0,
    };
  }

  if (periodBudgets.length === 0) {
    const range = getPeriodRange(selectedPeriod, monthStartDay);
    const daysLeft = getDaysLeftInPeriod(todayYmd, range);
    return {
      isCurrentPeriod: true,
      hasBudgets: false,
      totalLimit: 0,
      totalSpentInBudgets: 0,
      totalRemaining: 0,
      daysLeft,
      perDay: 0,
    };
  }

  const summaries = calculateBudgetSummaries(
    budgets,
    transactions,
    categories,
    selectedPeriod,
    monthStartDay
  );

  const totalLimit = summaries.reduce((sum, s) => sum + s.budget.limit, 0);
  const totalSpentInBudgets = summaries.reduce((sum, s) => sum + s.spent, 0);
  const totalRemaining = summaries.reduce((sum, s) => sum + s.remaining, 0);

  const range = getPeriodRange(selectedPeriod, monthStartDay);
  const daysLeft = Math.max(1, getDaysLeftInPeriod(todayYmd, range));
  const perDay = Math.round(Math.max(0, totalRemaining) / daysLeft);

  return {
    isCurrentPeriod: true,
    hasBudgets: true,
    totalLimit,
    totalSpentInBudgets,
    totalRemaining,
    daysLeft,
    perDay,
  };
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  colour: string;
  icon: string;
  amount: number;
  percentage: number;
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  startDate: string,
  endDate: string
): CategoryBreakdownItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (tx.date < startDate || tx.date > endDate) continue;
    const catId = tx.categoryId ?? 'uncategorized';
    totals.set(catId, (totals.get(catId) ?? 0) + tx.amount);
    grandTotal += tx.amount;
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [catId, amount] of totals.entries()) {
    const cat = categoryMap.get(catId);
    items.push({
      categoryId: catId,
      name: cat?.name ?? 'Other',
      colour: cat?.colour ?? '#64748B',
      icon: cat?.icon ?? 'ellipsis',
      amount,
      percentage: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

export interface MonthlyCashflowPoint {
  periodMonth: string;
  label: string;
  income: number;
  expense: number;
  incomeRupees: number;
  expenseRupees: number;
}

export function calculateMonthlyIncomeVsExpense(
  transactions: Transaction[],
  endPeriodMonth: string,
  monthsCount: number,
  monthStartDay: number
): MonthlyCashflowPoint[] {
  const points: MonthlyCashflowPoint[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const periodMonth = addMonthsToPeriod(endPeriodMonth, -i);
    const totals = calculatePeriodTotals(transactions, periodMonth, monthStartDay);
    points.push({
      periodMonth,
      label: formatMonthShort(periodMonth),
      income: totals.income,
      expense: totals.expense,
      incomeRupees: Math.round(totals.income / 100),
      expenseRupees: Math.round(totals.expense / 100),
    });
  }
  return points;
}

export interface TransactionDayGroup {
  date: string;
  income: number;
  expense: number;
  net: number; // income - expense (transfers excluded from daily spend/income total)
  transactions: Transaction[];
}

export function groupTransactionsByDate(transactions: Transaction[]): TransactionDayGroup[] {
  const sorted = [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const groups: TransactionDayGroup[] = [];
  const map = new Map<string, TransactionDayGroup>();

  for (const tx of sorted) {
    let group = map.get(tx.date);
    if (!group) {
      group = {
        date: tx.date,
        income: 0,
        expense: 0,
        net: 0,
        transactions: [],
      };
      map.set(tx.date, group);
      groups.push(group);
    }
    group.transactions.push(tx);
    if (tx.type === 'income') {
      group.income += tx.amount;
      group.net += tx.amount;
    } else if (tx.type === 'expense') {
      group.expense += tx.amount;
      group.net -= tx.amount;
    }
  }

  return groups;
}
