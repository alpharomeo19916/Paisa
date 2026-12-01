import { useMemo, useState } from 'react';
import { ArrowLeftRight, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { groupTransactionsByDate } from '../logic/calculations';
import { formatReadableDateGroup, getTodayLocal } from '../utils/date';
import { formatPaise } from '../utils/money';
import { getCategoryIcon } from '../utils/icons';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { TransactionAmount } from '../components/TransactionAmount';
import { EmptyState } from '../components/EmptyState';
import { TransactionType } from '../types';

export function TransactionsPage() {
  const transactions = useBudgetStore((s) => s.transactions);
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const settings = useBudgetStore((s) => s.settings);
  const openAddTransaction = useBudgetStore((s) => s.openAddTransaction);
  const openEditTransaction = useBudgetStore((s) => s.openEditTransaction);
  const deleteTransaction = useBudgetStore((s) => s.deleteTransaction);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const cs = settings.currencySymbol;
  const todayYmd = getTodayLocal();

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (
        accountFilter !== 'all' &&
        tx.accountId !== accountFilter &&
        tx.toAccountId !== accountFilter
      ) {
        return false;
      }
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (q) {
        const catName = tx.categoryId ? (categoryMap.get(tx.categoryId)?.name ?? '') : '';
        const accName = accountMap.get(tx.accountId)?.name ?? '';
        const toAccName = tx.toAccountId ? (accountMap.get(tx.toAccountId)?.name ?? '') : '';
        const haystack = `${tx.note} ${catName} ${accName} ${toAccName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    transactions,
    typeFilter,
    categoryFilter,
    accountFilter,
    dateFrom,
    dateTo,
    searchQuery,
    categoryMap,
    accountMap,
  ]);

  const grouped = useMemo(() => groupTransactionsByDate(filteredTransactions), [filteredTransactions]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    accountFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setAccountFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Transactions
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {filteredTransactions.length}{' '}
            {filteredTransactions.length === 1 ? 'entry' : 'entries'}
            {hasActiveFilters ? ' matching filters' : ' total'}
          </p>
        </div>
        <Button onClick={() => openAddTransaction('expense')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add entry</span>
        </Button>
      </div>

      {/* Search & Filters */}
      <Card variant="default" padding="sm" className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search transactions"
              placeholder="Search note, category, or account..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-stone-200 bg-white pl-10 pr-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by transaction type"
            className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-[#192233] shrink-0"
          >
            {(['all', 'expense', 'income', 'transfer'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={typeFilter === t}
                onClick={() => setTypeFilter(t)}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  typeFilter === t
                    ? 'bg-white text-stone-900 shadow-sm dark:bg-[#121824] dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
          >
            <option value="all">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
          />

          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
          />
        </div>

        {hasActiveFilters ? (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </Button>
          </div>
        ) : null}
      </Card>

      {/* Transactions List Grouped by Date */}
      {grouped.length === 0 ? (
        transactions.length === 0 ? (
          <EmptyState
            icon={<Plus className="h-6 w-6" />}
            title="No transactions recorded"
            description="Tap below to log your first expense, income, or account transfer."
            actionLabel="Add your first expense"
            onAction={() => openAddTransaction('expense')}
          />
        ) : (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="No matching transactions"
            description="Try clearing or adjusting your search and filter criteria."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        )
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <Card key={group.date} variant="default" padding="none">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-stone-50/90 border-b border-stone-200/80 rounded-t-2xl dark:bg-[#182032]/75 dark:border-white/[0.07]">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-200">
                  {formatReadableDateGroup(group.date, todayYmd)}
                </span>
                <div className="flex items-center gap-3 text-xs font-ledger tabular-nums">
                  {group.income > 0 ? (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      +{formatPaise(group.income, { currencySymbol: cs, showSign: 'never' })}
                    </span>
                  ) : null}
                  {group.expense > 0 ? (
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      -{formatPaise(group.expense, { currencySymbol: cs, showSign: 'never' })}
                    </span>
                  ) : null}
                  {group.income === 0 && group.expense === 0 ? (
                    <span className="font-sans text-stone-500 dark:text-stone-400">Transfer only</span>
                  ) : null}
                </div>
              </div>

              <div className="divide-y divide-stone-100 dark:divide-white/[0.06]">
                {group.transactions.map((tx) => {
                  const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                  const acc = accountMap.get(tx.accountId);
                  const toAcc = tx.toAccountId ? accountMap.get(tx.toAccountId) : undefined;
                  const CatIcon = getCategoryIcon(cat?.icon);
                  const colour = cat?.colour ?? '#2563EB';

                  const title =
                    tx.type === 'transfer'
                      ? `${acc?.name ?? 'Account'} → ${toAcc?.name ?? 'Account'}`
                      : tx.note || cat?.name || 'Transaction';
                  const subtitle =
                    tx.type === 'transfer'
                      ? tx.note || 'Transfer'
                      : `${cat?.name ?? 'Other'} · ${acc?.name ?? 'Account'}`;

                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 px-3.5 sm:px-5 py-3"
                    >
                      <button
                        type="button"
                        data-row-trigger="true"
                        onClick={() => openEditTransaction(tx)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 cursor-pointer"
                      >
                        {tx.type === 'transfer' ? (
                          <div className="h-9 w-9 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center shrink-0 dark:bg-[#192233] dark:text-stone-300">
                            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                          </div>
                        ) : (
                          <div
                            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${colour}1A`, color: colour }}
                            aria-hidden="true"
                          >
                            <CatIcon className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                            {title}
                          </p>
                          <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                            {subtitle}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <TransactionAmount
                          type={tx.type}
                          amount={tx.amount}
                          currencySymbol={cs}
                          className="text-sm mr-0.5"
                        />
                        <button
                          type="button"
                          onClick={() => openEditTransaction(tx)}
                          aria-label={`Edit ${title}`}
                          className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:text-stone-400 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteTransaction(tx.id)}
                          aria-label={`Delete ${title}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-stone-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
