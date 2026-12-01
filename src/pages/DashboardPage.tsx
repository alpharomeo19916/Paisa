import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  PiggyBank,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import {
  calculateAllAccountBalances,
  calculateBudgetSummaries,
  calculatePeriodTotals,
  calculateSafeToSpendPerDay,
  calculateTotalBalance,
} from '../logic/calculations';
import { buildDashboardGreeting } from '../logic/greeting';
import { formatPeriodLabel, formatReadableDateGroup, getTodayLocal } from '../utils/date';
import { formatPaise } from '../utils/money';
import { getAccountIcon, getAccountTypeLabel, getCategoryIcon } from '../utils/icons';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { ProgressBar } from '../components/ProgressBar';
import { CategoryChip } from '../components/CategoryChip';
import { TransactionAmount } from '../components/TransactionAmount';
import { EmptyState } from '../components/EmptyState';
import {
  CoinStackIllustration,
  GuillocheWavePattern,
  RupeeMintSeal,
} from '../components/MoneyVisuals';

export function DashboardPage() {
  const user = useBudgetStore((s) => s.user);
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const transactions = useBudgetStore((s) => s.transactions);
  const budgets = useBudgetStore((s) => s.budgets);
  const settings = useBudgetStore((s) => s.settings);
  const selectedPeriod = useBudgetStore((s) => s.selectedPeriod);
  const openAddTransaction = useBudgetStore((s) => s.openAddTransaction);
  const openEditTransaction = useBudgetStore((s) => s.openEditTransaction);
  const loadSampleData = useBudgetStore((s) => s.loadSampleData);
  const showToast = useBudgetStore((s) => s.showToast);

  const todayYmd = getTodayLocal();
  const cs = settings.currencySymbol;
  const periodLabel = formatPeriodLabel(selectedPeriod, settings.monthStartDay);

  const accountBalances = useMemo(
    () => calculateAllAccountBalances(accounts, transactions),
    [accounts, transactions]
  );

  const totalBalance = useMemo(
    () => calculateTotalBalance(accounts, transactions),
    [accounts, transactions]
  );

  const periodTotals = useMemo(
    () => calculatePeriodTotals(transactions, selectedPeriod, settings.monthStartDay),
    [transactions, selectedPeriod, settings.monthStartDay]
  );

  const safeToSpend = useMemo(
    () =>
      calculateSafeToSpendPerDay(
        budgets,
        transactions,
        categories,
        selectedPeriod,
        settings.monthStartDay,
        todayYmd
      ),
    [budgets, transactions, categories, selectedPeriod, settings.monthStartDay, todayYmd]
  );

  const budgetSummaries = useMemo(
    () =>
      calculateBudgetSummaries(
        budgets,
        transactions,
        categories,
        selectedPeriod,
        settings.monthStartDay
      ),
    [budgets, transactions, categories, selectedPeriod, settings.monthStartDay]
  );

  const totalBudgetLimit = useMemo(
    () => budgetSummaries.reduce((acc, item) => acc + item.budget.limit, 0),
    [budgetSummaries]
  );

  const totalBudgetSpent = useMemo(
    () => budgetSummaries.reduce((acc, item) => acc + item.spent, 0),
    [budgetSummaries]
  );

  const budgetUsedPct =
    totalBudgetLimit > 0
      ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetLimit) * 100))
      : 0;

  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort((a, b) =>
          a.date !== b.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)
        )
        .slice(0, 6),
    [transactions]
  );

  const visibleAccounts = useMemo(
    () => accounts.filter((a) => !a.archived || (accountBalances[a.id] ?? 0) !== 0),
    [accounts, accountBalances]
  );

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const greeting = useMemo(
    () =>
      buildDashboardGreeting({
        displayName: user?.displayName,
        hour: new Date().getHours(),
        hasTransactions: transactions.length > 0,
        isCurrentPeriod: safeToSpend.isCurrentPeriod,
        hasBudgets: safeToSpend.hasBudgets,
        totalRemaining: safeToSpend.totalRemaining,
        periodLabel,
      }),
    [
      user?.displayName,
      transactions.length,
      safeToSpend.isCurrentPeriod,
      safeToSpend.hasBudgets,
      safeToSpend.totalRemaining,
      periodLabel,
    ]
  );

  const savingsRatePct =
    periodTotals.income > 0
      ? Math.round(((periodTotals.income - periodTotals.expense) / periodTotals.income) * 100)
      : null;

  const handleLoadSample = async () => {
    await loadSampleData();
    showToast({ message: 'Sample data loaded', tone: 'success' });
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Month Switcher */}
      <header
        data-testid="dashboard-welcome"
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400">
            {greeting.eyebrow}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 text-balance">
            {greeting.headline}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {greeting.subtitle}
          </p>
        </div>
        <div className="shrink-0 self-start sm:self-end">
          <MonthSwitcher />
        </div>
      </header>

      {/* Focal Hero Treasury Card: Safe-to-Spend per day */}
      <Card
        variant="mint"
        filigree
        padding="lg"
        className="overflow-hidden"
      >
        <GuillocheWavePattern />
        {/* Subtle brass-gold radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-amber-300/[0.09] blur-2xl"
        />
        <div className="relative z-10">
          {safeToSpend.isCurrentPeriod ? (
            safeToSpend.hasBudgets ? (
              <div className="space-y-5">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <RupeeMintSeal size="lg" tone="gold" className="hidden sm:inline-flex mt-1" />
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-amber-200/95">
                        <CalendarClock className="h-4 w-4 text-amber-300" aria-hidden="true" />
                        <span>Safe to spend per day</span>
                      </div>
                      <p
                        data-testid="safe-to-spend-value"
                        className="mt-2 font-ledger text-3xl sm:text-[2.65rem] leading-none font-bold tracking-tight tabular-nums text-white"
                      >
                        {formatPaise(safeToSpend.perDay, { currencySymbol: cs })}
                      </p>
                      <p className="mt-2.5 text-sm text-blue-100/90 tabular-nums">
                        {safeToSpend.totalRemaining >= 0
                          ? `${formatPaise(safeToSpend.totalRemaining, { currencySymbol: cs })} left across budgets`
                          : `${formatPaise(Math.abs(safeToSpend.totalRemaining), { currencySymbol: cs })} over budgets`}
                        {' · '}
                        {safeToSpend.daysLeft} {safeToSpend.daysLeft === 1 ? 'day' : 'days'} left in period
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <Button
                      variant="secondary"
                      onClick={() => openAddTransaction('expense')}
                      className="!bg-white !text-blue-950 hover:!bg-amber-50 !border-amber-200/70 shadow-sm"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add expense</span>
                    </Button>
                  </div>
                </div>

                {/* Inline Budget Utilization Bar */}
                {totalBudgetLimit > 0 ? (
                  <div className="pt-3 pb-1 border-t border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs text-blue-100/85 font-ledger tabular-nums">
                      <span className="min-w-0">
                        Budget pace · {formatPaise(totalBudgetSpent, { currencySymbol: cs })} spent of{' '}
                        {formatPaise(totalBudgetLimit, { currencySymbol: cs })}
                      </span>
                      <span className="font-semibold text-amber-200 whitespace-nowrap shrink-0">
                        {budgetUsedPct}% used
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          safeToSpend.totalRemaining < 0
                            ? 'bg-rose-400'
                            : budgetUsedPct >= 80
                              ? 'bg-amber-300'
                              : 'bg-emerald-400'
                        }`}
                        style={{ width: `${budgetUsedPct}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <RupeeMintSeal size="lg" tone="gold" className="hidden sm:inline-flex mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-amber-200/95">Safe to spend per day</p>
                    <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-white text-balance">
                      Set a monthly budget to unlock your daily allowance
                    </h2>
                    <p className="mt-1 text-sm text-blue-100/90 max-w-2xl">
                      Once you add a limit for Food, Groceries, or other categories, BudgetBeacon calculates
                      how much you can spend each day.
                    </p>
                  </div>
                </div>
                <Link
                  to="/budgets"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-blue-950 hover:bg-amber-50 border border-amber-200/60 shrink-0 whitespace-nowrap shadow-sm"
                >
                  <PiggyBank className="h-4 w-4" aria-hidden="true" />
                  <span>Set budgets</span>
                </Link>
              </div>
            )
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <RupeeMintSeal size="lg" tone="gold" className="hidden sm:inline-flex mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-200/95">Period net savings</p>
                  <p className="mt-2 font-ledger text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-white">
                    {formatPaise(periodTotals.net, { currencySymbol: cs, showSign: 'always' })}
                  </p>
                  <p className="mt-1 text-sm text-blue-100/90">
                    Daily safe-to-spend is shown only for the active period.
                  </p>
                </div>
              </div>
              <Link
                to="/reports"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 border border-amber-200/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 shrink-0 whitespace-nowrap"
              >
                <span>View reports</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </Card>

      {/* Primary KPI Trio: Total Balance, Income, Expense */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-stone-400">
            <span>Total balance</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="total-balance-value"
            className="mt-2.5 font-ledger text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100"
          >
            {formatPaise(totalBalance, { currencySymbol: cs })}
          </p>
          <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-white/[0.06]">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Across {visibleAccounts.length} {visibleAccounts.length === 1 ? 'account' : 'accounts'}
            </p>
          </div>
        </Card>

        <Card variant="default" padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-stone-400">
            <span>Income this period</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="period-income-value"
            className="mt-2.5 font-ledger text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400"
          >
            +{formatPaise(periodTotals.income, { currencySymbol: cs, showSign: 'never' })}
          </p>
          <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-white/[0.06]">
            <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
              {savingsRatePct !== null
                ? `Net cashflow ${formatPaise(periodTotals.net, { currencySymbol: cs, showSign: 'always' })}`
                : 'Excludes account transfers'}
            </p>
          </div>
        </Card>

        <Card variant="default" padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-stone-400">
            <span>Spent this period</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            data-testid="period-expense-value"
            className="mt-2.5 font-ledger text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400"
          >
            -{formatPaise(periodTotals.expense, { currencySymbol: cs, showSign: 'never' })}
          </p>
          <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-white/[0.06]">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {savingsRatePct !== null
                ? `${Math.max(0, savingsRatePct)}% of period income saved`
                : 'Excludes account transfers'}
            </p>
          </div>
        </Card>
      </div>

      {/* Empty state CTA if user has zero transactions */}
      {transactions.length === 0 ? (
        <EmptyState
          icon={<CoinStackIllustration />}
          title="No transactions yet"
          description="Add your first expense or income entry in seconds, or load sample Indian data to explore."
          actionLabel="Add your first expense"
          onAction={() => openAddTransaction('expense')}
          secondaryActionLabel="Load sample data"
          onSecondaryAction={() => void handleLoadSample()}
        />
      ) : null}

      {/* Two-Column Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Balances + Top Budgets */}
        <div className="lg:col-span-5 space-y-6">
          {/* Account Balances */}
          <Card variant="default" padding="none">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-white/[0.07]">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Accounts
              </h2>
              <Link
                to="/settings"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Manage
              </Link>
            </div>
            <div className="divide-y divide-stone-100 dark:divide-white/[0.06]">
              {visibleAccounts.map((acc) => {
                const Icon = getAccountIcon(acc.type);
                const bal = accountBalances[acc.id] ?? acc.openingBalance;
                return (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0 dark:bg-[#182032] dark:text-stone-300">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                          {acc.name}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {getAccountTypeLabel(acc.type)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-ledger tabular-nums text-sm font-semibold shrink-0 ${
                        bal < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-stone-900 dark:text-stone-100'
                      }`}
                    >
                      {formatPaise(bal, { currencySymbol: cs })}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Top Budgets */}
          <Card variant="default" padding="none">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-white/[0.07]">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Top budgets
              </h2>
              <Link
                to="/budgets"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                All budgets
              </Link>
            </div>
            {budgetSummaries.length === 0 ? (
              <div className="px-5 py-6 text-center space-y-2">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  No budgets set for this period.
                </p>
                <Link
                  to="/budgets"
                  className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline dark:text-blue-400"
                >
                  <span>Set category budgets</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-white/[0.06]">
                {budgetSummaries.slice(0, 4).map((item) => (
                  <div key={item.budget.id} className="px-5 py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <CategoryChip category={item.category} size="sm" />
                      <div className="text-right font-ledger tabular-nums text-xs">
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {formatPaise(item.spent, { currencySymbol: cs })}
                        </span>
                        <span className="text-stone-500 dark:text-stone-400">
                          {' / '}
                          {formatPaise(item.budget.limit, { currencySymbol: cs })}
                        </span>
                      </div>
                    </div>
                    <ProgressBar
                      percentage={item.percentage}
                      status={item.status}
                      label={`${item.category?.name ?? 'Category'} budget`}
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Recent Entries */}
        <Card variant="default" padding="none" className="lg:col-span-7">
          <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-white/[0.07]">
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Recent entries
            </h2>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              View all
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="px-5 py-10 text-center space-y-3">
              <Sparkles className="h-6 w-6 mx-auto text-stone-400" aria-hidden="true" />
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Your latest expenses, income, and transfers will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-white/[0.06]">
              {recentTransactions.map((tx) => {
                const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                const acc = accountMap.get(tx.accountId);
                const toAcc = tx.toAccountId ? accountMap.get(tx.toAccountId) : undefined;
                const CatIcon = getCategoryIcon(cat?.icon);
                const catColour = cat?.colour ?? '#2563EB';
                const primaryLabel =
                  tx.type === 'transfer'
                    ? `${acc?.name ?? 'Account'} → ${toAcc?.name ?? 'Account'}`
                    : tx.note || cat?.name || 'Transaction';
                const secondaryParts =
                  tx.type === 'transfer'
                    ? [tx.note || 'Transfer', formatReadableDateGroup(tx.date, todayYmd)]
                    : [
                        cat?.name ?? 'Other',
                        acc?.name ?? 'Account',
                        formatReadableDateGroup(tx.date, todayYmd),
                      ];

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => openEditTransaction(tx)}
                    className="w-full min-h-[62px] flex items-center justify-between gap-3 px-5 py-3 text-left hover:bg-stone-50/90 dark:hover:bg-[#182032]/75 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {tx.type === 'transfer' ? (
                        <div className="h-9 w-9 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center shrink-0 dark:bg-[#182032] dark:text-stone-300">
                          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                        </div>
                      ) : (
                        <div
                          className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${catColour}1A`, color: catColour }}
                          aria-hidden="true"
                        >
                          <CatIcon className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                          {primaryLabel}
                        </p>
                        <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                          {secondaryParts.filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <TransactionAmount
                      type={tx.type}
                      amount={tx.amount}
                      currencySymbol={cs}
                      className="text-sm shrink-0"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
