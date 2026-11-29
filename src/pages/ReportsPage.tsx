import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, PieChart as PieChartIcon } from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import {
  calculateCategoryBreakdown,
  calculateMonthlyIncomeVsExpense,
  filterTransactionsInRange,
} from '../logic/calculations';
import { addDaysLocal, getPeriodForDate, getPeriodRange, getTodayLocal } from '../utils/date';
import { formatPaise } from '../utils/money';
import { buildTransactionsCsv, downloadTextFile } from '../utils/csv';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';

export function ReportsPage() {
  const transactions = useBudgetStore((s) => s.transactions);
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const settings = useBudgetStore((s) => s.settings);
  const selectedPeriod = useBudgetStore((s) => s.selectedPeriod);
  const showToast = useBudgetStore((s) => s.showToast);

  const cs = settings.currencySymbol;
  const todayYmd = getTodayLocal();
  const periodRange = useMemo(
    () => getPeriodRange(selectedPeriod, settings.monthStartDay),
    [selectedPeriod, settings.monthStartDay]
  );

  const [startDate, setStartDate] = useState(periodRange.startDate);
  const [endDate, setEndDate] = useState(periodRange.endDate);

  const rangeTransactions = useMemo(
    () => filterTransactionsInRange(transactions, startDate, endDate),
    [transactions, startDate, endDate]
  );

  const rangeTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of rangeTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [rangeTransactions]);

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(transactions, categories, startDate, endDate),
    [transactions, categories, startDate, endDate]
  );

  const endPeriodForChart = useMemo(
    () => getPeriodForDate(endDate || todayYmd, settings.monthStartDay),
    [endDate, todayYmd, settings.monthStartDay]
  );

  const monthlySeries = useMemo(
    () =>
      calculateMonthlyIncomeVsExpense(
        transactions,
        endPeriodForChart,
        6,
        settings.monthStartDay
      ),
    [transactions, endPeriodForChart, settings.monthStartDay]
  );

  const donutData = useMemo(
    () =>
      categoryBreakdown.map((item) => ({
        ...item,
        rupees: Math.round(item.amount / 100),
      })),
    [categoryBreakdown]
  );

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(rangeTransactions, accounts, categories);
    downloadTextFile(`paisa-${startDate}-to-${endDate}.csv`, csv, 'text/csv;charset=utf-8');
    showToast({
      message: `Exported ${rangeTransactions.length} entries to CSV`,
      tone: 'success',
    });
  };

  const applyPreset = (preset: 'period' | '30d' | '90d') => {
    if (preset === 'period') {
      const r = getPeriodRange(selectedPeriod, settings.monthStartDay);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    } else if (preset === '30d') {
      setStartDate(addDaysLocal(todayYmd, -29));
      setEndDate(todayYmd);
    } else {
      setStartDate(addDaysLocal(todayYmd, -89));
      setEndDate(todayYmd);
    }
  };

  const isDark = settings.theme === 'dark';
  const gridStroke = isDark ? '#292524' : '#E7E5E4';
  const tickFill = isDark ? '#A8A29E' : '#78716C';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Reports
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            See where your money went and compare monthly cashflow.
          </p>
        </div>
        <Button variant="secondary" onClick={handleExportCsv}>
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Date Range Picker */}
      <Card variant="default" padding="sm">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            <div>
              <label
                htmlFor="report-start-date"
                className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1"
              >
                From date
              </label>
              <input
                id="report-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
              />
            </div>
            <div>
              <label
                htmlFor="report-end-date"
                className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1"
              >
                To date
              </label>
              <input
                id="report-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => applyPreset('period')}>
              Current period
            </Button>
            <Button variant="ghost" size="sm" onClick={() => applyPreset('30d')}>
              Last 30 days
            </Button>
            <Button variant="ghost" size="sm" onClick={() => applyPreset('90d')}>
              Last 90 days
            </Button>
          </div>
        </div>
      </Card>

      {/* Range Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Income in range
          </p>
          <p className="mt-1.5 font-ledger text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{formatPaise(rangeTotals.income, { currencySymbol: cs, showSign: 'never' })}
          </p>
        </Card>
        <Card variant="default" padding="md">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Expense in range
          </p>
          <p className="mt-1.5 font-ledger text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatPaise(rangeTotals.expense, { currencySymbol: cs, showSign: 'never' })}
          </p>
        </Card>
        <Card variant="banknote" padding="md">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Net cashflow
          </p>
          <p
            className={`mt-1.5 font-ledger text-2xl font-bold tabular-nums ${
              rangeTotals.net < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-blue-700 dark:text-blue-400'
            }`}
          >
            {formatPaise(rangeTotals.net, { currencySymbol: cs, showSign: 'always' })}
          </p>
        </Card>
      </div>

      {/* Spending by Category Donut Chart */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Spending by category
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Expense distribution from {startDate} to {endDate}
          </p>
        </div>

        {donutData.length === 0 ? (
          <EmptyState
            icon={<PieChartIcon className="h-6 w-6" />}
            title="No expenses in this date range"
            description="Adjust the date range above or log an expense to see category breakdowns."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="relative lg:col-span-5 h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={64}
                    outerRadius={96}
                    paddingAngle={2}
                    stroke={isDark ? '#111724' : '#FFFFFF'}
                    strokeWidth={2}
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.colour} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      formatPaise(Number(value ?? 0), { currencySymbol: cs })
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: `1px solid ${gridStroke}`,
                      backgroundColor: isDark ? '#111724' : '#FFFFFF',
                      color: isDark ? '#F5F5F4' : '#1C1917',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  Total spent
                </span>
                <span className="font-ledger text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100 truncate max-w-[110px]">
                  {formatPaise(rangeTotals.expense, { currencySymbol: cs })}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-stone-100 dark:divide-white/[0.06]">
              {categoryBreakdown.map((item) => (
                <div
                  key={item.categoryId}
                  className="py-2.5 space-y-1.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{ backgroundColor: item.colour }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium text-stone-800 dark:text-stone-200">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 font-ledger tabular-nums shrink-0">
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        {item.percentage.toFixed(1)}%
                      </span>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {formatPaise(item.amount, { currencySymbol: cs })}
                      </span>
                    </div>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-[#182032]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(2, item.percentage))}%`,
                        backgroundColor: item.colour,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Income vs Expense by Month Bar Chart */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Income vs expense by month
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Last 6 periods (transfers excluded)
          </p>
        </div>

        <div className="h-72 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: tickFill, fontSize: 12 }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: tickFill, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${cs}${Number(v).toLocaleString('en-IN')}`}
                width={72}
              />
              <Tooltip
                formatter={(value, name) => [
                  formatPaise(Number(value ?? 0) * 100, { currencySymbol: cs }),
                  name === 'incomeRupees' ? 'Income' : 'Expense',
                ]}
                contentStyle={{
                  borderRadius: '12px',
                  border: `1px solid ${gridStroke}`,
                  backgroundColor: isDark ? '#121824' : '#FFFFFF',
                  color: isDark ? '#F5F5F4' : '#1C1917',
                  fontSize: '12px',
                }}
              />
              <Legend
                formatter={(value) => (value === 'incomeRupees' ? 'Income' : 'Expense')}
                wrapperStyle={{ fontSize: '12px' }}
              />
              <Bar dataKey="incomeRupees" name="incomeRupees" fill="#16A34A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expenseRupees" name="expenseRupees" fill="#DC2626" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
