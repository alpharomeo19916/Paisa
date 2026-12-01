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

interface BarHoverCursorProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  isDark: boolean;
}

function BarHoverCursor({ x = 0, y = 0, width = 0, height = 0, isDark }: BarHoverCursorProps) {
  if (width <= 0 || height <= 0) return null;
  const insetX = Math.min(4, width * 0.08);
  const rx = Math.max(0, x + insetX);
  const rw = Math.max(0, width - insetX * 2);

  return (
    <g className="pointer-events-none">
      <rect
        x={rx}
        y={y}
        width={rw}
        height={height}
        rx={12}
        ry={12}
        fill="url(#barCursorGrad)"
        stroke={isDark ? 'rgba(129, 140, 248, 0.42)' : 'rgba(37, 99, 235, 0.24)'}
        strokeWidth={1}
      />
    </g>
  );
}

interface MonthlyTooltipPayloadItem {
  dataKey?: string;
  value?: number;
  payload?: {
    label?: string;
    incomeRupees?: number;
    expenseRupees?: number;
  };
}

function MonthlyBarTooltip({
  active,
  payload,
  label,
  currencySymbol,
}: {
  active?: boolean;
  payload?: ReadonlyArray<MonthlyTooltipPayloadItem>;
  label?: string | number;
  currencySymbol: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const row = payload[0]?.payload;
  const incomeRupees = Number(
    row?.incomeRupees ?? payload.find((p) => p.dataKey === 'incomeRupees')?.value ?? 0
  );
  const expenseRupees = Number(
    row?.expenseRupees ?? payload.find((p) => p.dataKey === 'expenseRupees')?.value ?? 0
  );
  const netPaise = Math.round((incomeRupees - expenseRupees) * 100);

  return (
    <div className="min-w-[188px] rounded-2xl border border-indigo-200/80 bg-white/90 px-3.5 py-2.5 text-xs shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-indigo-400/25 dark:bg-[#0F172A]/90 dark:shadow-black/50">
      <p className="mb-2 font-display text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-300">
        {label ?? row?.label}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-stone-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
            Income
          </span>
          <span className="font-ledger font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{formatPaise(Math.round(incomeRupees * 100), { currencySymbol, showSign: 'never' })}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-stone-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]" />
            Expense
          </span>
          <span className="font-ledger font-bold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatPaise(Math.round(expenseRupees * 100), { currencySymbol, showSign: 'never' })}
          </span>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-4 border-t border-stone-200/70 pt-1.5 dark:border-white/10">
        <span className="font-medium text-stone-500 dark:text-slate-400">Net</span>
        <span
          className={`font-ledger font-bold tabular-nums ${
            netPaise < 0
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-blue-700 dark:text-blue-400'
          }`}
        >
          {formatPaise(netPaise, { currencySymbol, showSign: 'always' })}
        </span>
      </div>
    </div>
  );
}

interface PieTooltipPayloadItem {
  value?: number;
  payload?: {
    name?: string;
    colour?: string;
    percentage?: number;
    amount?: number;
  };
}

function CategoryPieTooltip({
  active,
  payload,
  currencySymbol,
}: {
  active?: boolean;
  payload?: ReadonlyArray<PieTooltipPayloadItem>;
  currencySymbol: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  const amount = Number(item?.amount ?? payload[0]?.value ?? 0);
  const colour = item?.colour ?? '#60A5FA';

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-white/90 px-3.5 py-2.5 text-xs shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-indigo-400/25 dark:bg-[#0F172A]/90 dark:shadow-black/50">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: colour, boxShadow: `0 0 8px ${colour}` }}
        />
        <span className="font-semibold text-stone-900 dark:text-slate-100">{item?.name}</span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4 font-ledger tabular-nums">
        <span className="font-bold text-stone-900 dark:text-white">
          {formatPaise(amount, { currencySymbol })}
        </span>
        {typeof item?.percentage === 'number' && (
          <span className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
            {item.percentage.toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  );
}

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
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null);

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

  const hoveredCategory = useMemo(
    () => donutData.find((d) => d.categoryId === hoveredCategoryId) ?? null,
    [donutData, hoveredCategoryId]
  );

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(rangeTransactions, accounts, categories);
    downloadTextFile(`budgetbeacon-${startDate}-to-${endDate}.csv`, csv, 'text/csv;charset=utf-8');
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
  const gridStroke = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
  const tickFill = isDark ? '#94A3B8' : '#64748B';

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
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-2xl transition-all duration-300"
                style={{
                  background: hoveredCategory
                    ? `radial-gradient(circle, ${hoveredCategory.colour}40 0%, transparent 72%)`
                    : isDark
                      ? 'radial-gradient(circle, rgba(96, 165, 250, 0.18) 0%, transparent 72%)'
                      : 'radial-gradient(circle, rgba(37, 99, 235, 0.12) 0%, transparent 72%)',
                }}
              />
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
                    paddingAngle={3}
                    cornerRadius={5}
                    stroke={isDark ? '#111A2E' : '#FFFFFF'}
                    strokeWidth={2}
                    animationBegin={60}
                    animationDuration={750}
                    animationEasing="ease-out"
                    onMouseLeave={() => setHoveredCategoryId(null)}
                  >
                    {donutData.map((entry) => {
                      const isActive = hoveredCategoryId === entry.categoryId;
                      const isDimmed =
                        hoveredCategoryId !== null && hoveredCategoryId !== entry.categoryId;

                      return (
                        <Cell
                          key={entry.categoryId}
                          fill={entry.colour}
                          fillOpacity={isDimmed ? 0.32 : 1}
                          onMouseEnter={() => setHoveredCategoryId(entry.categoryId)}
                          style={{
                            cursor: 'pointer',
                            filter: isActive ? `drop-shadow(0 0 10px ${entry.colour}99)` : 'none',
                            transform: isActive ? 'scale(1.035)' : 'scale(1)',
                            transformOrigin: 'center',
                            transition:
                              'fill-opacity 0.22s ease, filter 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => (
                      <CategoryPieTooltip
                        active={active}
                        payload={payload as ReadonlyArray<PieTooltipPayloadItem>}
                        currencySymbol={cs}
                      />
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 transition-colors">
                  {hoveredCategory ? hoveredCategory.name : 'Total spent'}
                </span>
                <span className="font-ledger text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100 truncate max-w-[118px]">
                  {formatPaise(
                    hoveredCategory ? hoveredCategory.amount : rangeTotals.expense,
                    { currencySymbol: cs }
                  )}
                </span>
                {hoveredCategory && (
                  <span className="mt-0.5 font-ledger text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                    {hoveredCategory.percentage.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-stone-100 dark:divide-white/[0.06]">
              {categoryBreakdown.map((item) => {
                const isActive = hoveredCategoryId === item.categoryId;
                const isDimmed =
                  hoveredCategoryId !== null && hoveredCategoryId !== item.categoryId;

                return (
                  <div
                    key={item.categoryId}
                    data-report-row
                    onMouseEnter={() => setHoveredCategoryId(item.categoryId)}
                    onMouseLeave={() => setHoveredCategoryId(null)}
                    className={`rounded-xl px-2.5 py-2.5 space-y-1.5 text-sm transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-blue-50/75 dark:bg-indigo-500/12 shadow-[inset_3px_0_0_var(--p-accent)]'
                        : isDimmed
                          ? 'opacity-60'
                          : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 rounded-sm shrink-0 transition-transform duration-200"
                          style={{
                            backgroundColor: item.colour,
                            transform: isActive ? 'scale(1.25)' : 'scale(1)',
                            boxShadow: isActive ? `0 0 10px ${item.colour}` : 'none',
                          }}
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
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-[#182032]">
                      <div
                        data-report-bar
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.min(100, Math.max(2, item.percentage))}%`,
                          backgroundColor: item.colour,
                          boxShadow: isActive ? `0 0 12px ${item.colour}` : 'none',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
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
            <BarChart
              data={monthlySeries}
              margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
              barGap={6}
              barCategoryGap="24%"
            >
              <defs>
                <linearGradient id="incomeBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34D399" stopOpacity={1} />
                  <stop offset="65%" stopColor="#10B981" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                </linearGradient>
                <linearGradient id="incomeBarActiveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6EE7B7" stopOpacity={1} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={1} />
                </linearGradient>
                <linearGradient id="expenseBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB7185" stopOpacity={1} />
                  <stop offset="65%" stopColor="#F43F5E" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#E11D48" stopOpacity={0.85} />
                </linearGradient>
                <linearGradient id="expenseBarActiveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FDA4AF" stopOpacity={1} />
                  <stop offset="100%" stopColor="#F43F5E" stopOpacity={1} />
                </linearGradient>
                <linearGradient id="barCursorGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={isDark ? 'rgba(99, 102, 241, 0.22)' : 'rgba(37, 99, 235, 0.11)'}
                  />
                  <stop
                    offset="100%"
                    stopColor={isDark ? 'rgba(56, 189, 248, 0.05)' : 'rgba(124, 58, 237, 0.03)'}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} vertical={false} />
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
                cursor={<BarHoverCursor isDark={isDark} />}
                content={({ active, payload, label }) => (
                  <MonthlyBarTooltip
                    active={active}
                    payload={payload as ReadonlyArray<MonthlyTooltipPayloadItem>}
                    label={label}
                    currencySymbol={cs}
                  />
                )}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={(value) => (value === 'incomeRupees' ? 'Income' : 'Expense')}
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar
                dataKey="incomeRupees"
                name="incomeRupees"
                fill="url(#incomeBarGrad)"
                radius={[8, 8, 2, 2]}
                animationBegin={60}
                animationDuration={750}
                animationEasing="ease-out"
                activeBar={{
                  fill: 'url(#incomeBarActiveGrad)',
                  stroke: '#6EE7B7',
                  strokeWidth: 1,
                  style: { filter: 'drop-shadow(0 0 10px rgba(52, 211, 153, 0.45))' },
                }}
              />
              <Bar
                dataKey="expenseRupees"
                name="expenseRupees"
                fill="url(#expenseBarGrad)"
                radius={[8, 8, 2, 2]}
                animationBegin={180}
                animationDuration={750}
                animationEasing="ease-out"
                activeBar={{
                  fill: 'url(#expenseBarActiveGrad)',
                  stroke: '#FDA4AF',
                  strokeWidth: 1,
                  style: { filter: 'drop-shadow(0 0 10px rgba(251, 113, 133, 0.45))' },
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
