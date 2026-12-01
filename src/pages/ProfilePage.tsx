import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Cloud,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  Plus,
  Repeat,
  Wallet,
} from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ProgressBar } from '../components/ProgressBar';
import { CategoryChip } from '../components/CategoryChip';
import { TransactionAmount } from '../components/TransactionAmount';
import { EmptyState } from '../components/EmptyState';
import { RupeeMintSeal } from '../components/MoneyVisuals';
import {
  calculateAllAccountBalances,
  calculateBudgetSummaries,
  calculateTotalBalance,
} from '../logic/calculations';
import { formatPaise } from '../utils/money';
import { formatPeriodLabel, formatShortDate } from '../utils/date';

type ProfileSection = 'all' | 'accounts' | 'transactions' | 'budgets' | 'categories' | 'recurring';

const SECTIONS: Array<{ id: ProfileSection; label: string }> = [
  { id: 'all', label: 'All saved data' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'categories', label: 'Categories' },
  { id: 'recurring', label: 'Recurring' },
];

export function ProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionParam = (searchParams.get('section') as ProfileSection) || 'all';

  const user = useBudgetStore((s) => s.user);
  const syncStatus = useBudgetStore((s) => s.syncStatus);
  const lastSyncedAt = useBudgetStore((s) => s.lastSyncedAt);
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const transactions = useBudgetStore((s) => s.transactions);
  const budgets = useBudgetStore((s) => s.budgets);
  const recurringRules = useBudgetStore((s) => s.recurringRules);
  const settings = useBudgetStore((s) => s.settings);
  const selectedPeriod = useBudgetStore((s) => s.selectedPeriod);
  const updateProfileDisplayName = useBudgetStore((s) => s.updateProfileDisplayName);
  const signOutUser = useBudgetStore((s) => s.signOutUser);
  const exportBackup = useBudgetStore((s) => s.exportBackup);
  const openAddTransaction = useBudgetStore((s) => s.openAddTransaction);
  const openEditTransaction = useBudgetStore((s) => s.openEditTransaction);
  const showToast = useBudgetStore((s) => s.showToast);

  const [nameInput, setNameInput] = useState(user?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setNameInput(user?.displayName ?? '');
  }, [user?.displayName]);

  const activeSection: ProfileSection = SECTIONS.some((s) => s.id === sectionParam)
    ? sectionParam
    : 'all';

  const setActiveSection = (section: ProfileSection) => {
    if (section === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ section });
    }
  };

  const accountBalances = useMemo(
    () => calculateAllAccountBalances(accounts, transactions),
    [accounts, transactions]
  );

  const totalBalance = useMemo(
    () => calculateTotalBalance(accounts, transactions),
    [accounts, transactions]
  );

  const sortedTransactions = useMemo(
    () =>
      [...transactions].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [transactions]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );
  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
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
    [budgets, categories, transactions, selectedPeriod, settings.monthStartDay]
  );

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !user) return;
    setSavingName(true);
    try {
      await updateProfileDisplayName(nameInput);
    } finally {
      setSavingName(false);
    }
  };

  const handleExportJson = () => {
    const payload = exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budgetbeacon-profile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: 'Profile backup downloaded', tone: 'success' }, 2500);
  };

  const handleSignOut = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await signOutUser();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const showAccounts = activeSection === 'all' || activeSection === 'accounts';
  const showTransactions = activeSection === 'all' || activeSection === 'transactions';
  const showBudgets = activeSection === 'all' || activeSection === 'budgets';
  const showCategories = activeSection === 'all' || activeSection === 'categories';
  const showRecurring = activeSection === 'all' || activeSection === 'recurring';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Profile & Saved Data
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Every account, entry, budget, category, and recurring rule saved in your profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => openAddTransaction('expense')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add entry</span>
          </Button>
        </div>
      </div>

      {/* Identity & Sync Passbook Card */}
      <Card variant="banknote" filigree>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover border-2 border-blue-600/40 dark:border-blue-400/40 shrink-0"
              />
            ) : (
              <div className="relative h-14 w-14 rounded-full bg-blue-700 text-white dark:bg-blue-400 dark:text-slate-950 text-lg font-bold flex items-center justify-center shrink-0 ring-2 ring-amber-400/50">
                {(user?.displayName || 'LP').slice(0, 2).toUpperCase()}
                <span className="sr-only">Profile seal</span>
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <RupeeMintSeal size="sm" tone="gold" />
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {user?.displayName || 'Local Profile'}
                </h2>
              </div>
              <p className="text-sm text-stone-500 dark:text-stone-400 truncate">
                {user?.email || 'Not signed in — data is saved locally in this browser'}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium">
                {user ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                    <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {syncStatus === 'syncing'
                        ? 'Syncing...'
                        : lastSyncedAt
                          ? 'Saved to cloud profile'
                          : 'Cloud profile connected'}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Local browser storage</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={loggingOut}
                onClick={() => void handleSignOut()}
                data-testid="profile-page-logout-btn"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Log in / Sign up to sync</span>
              </Button>
            )}
          </div>
        </div>

        {user ? (
          <form
            onSubmit={(e) => void handleSaveName(e)}
            className="mt-5 pt-4 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1 max-w-sm">
              <Input
                label="Profile display name"
                value={nameInput}
                maxLength={80}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              size="md"
              disabled={savingName || !nameInput.trim() || nameInput.trim() === user.displayName}
            >
              {savingName ? 'Saving...' : 'Save name'}
            </Button>
          </form>
        ) : null}
      </Card>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card variant="default" padding="sm">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Net Balance</p>
          <p className="mt-1 font-ledger text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
            {formatPaise(totalBalance, { currencySymbol: settings.currencySymbol })}
          </p>
        </Card>
        <Card variant="default" padding="sm">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Accounts</p>
          <p className="mt-1 font-ledger text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
            {accounts.length}
          </p>
        </Card>
        <Card variant="default" padding="sm">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Transactions</p>
          <p className="mt-1 font-ledger text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
            {transactions.length}
          </p>
        </Card>
        <Card variant="default" padding="sm">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Budgets</p>
          <p className="mt-1 font-ledger text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
            {budgets.length}
          </p>
        </Card>
        <Card variant="default" padding="sm" className="col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Recurring Rules</p>
          <p className="mt-1 font-ledger text-lg font-bold tabular-nums text-stone-900 dark:text-stone-100">
            {recurringRules.length}
          </p>
        </Card>
      </div>

      {/* Section Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter saved profile data"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {SECTIONS.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(sec.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                active
                  ? 'bg-blue-700 text-white dark:bg-blue-400 dark:text-slate-950'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50 dark:bg-[#121824] dark:border-stone-800 dark:text-stone-300 dark:hover:bg-[#192233]'
              }`}
            >
              {sec.label}
            </button>
          );
        })}
      </div>

      {/* Saved Accounts */}
      {showAccounts ? (
        <Card variant="default">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Saved Accounts ({accounts.length})
            </h3>
            <Link
              to="/settings"
              className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              Manage accounts
            </Link>
          </div>
          {accounts.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" aria-hidden="true" />}
              title="No accounts saved yet"
              description="Add a bank, UPI, cash, or credit card account in Settings."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {accounts.map((acc) => {
                const bal = accountBalances[acc.id] ?? acc.openingBalance;
                return (
                  <div
                    key={acc.id}
                    className="rounded-xl border border-stone-200 p-3.5 dark:border-stone-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {acc.name}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wide">
                        {acc.type.replace('_', ' ')}
                        {acc.archived ? ' · Archived' : ''}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-bold font-ledger tabular-nums shrink-0 ${
                        bal < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-stone-900 dark:text-stone-100'
                      }`}
                    >
                      {formatPaise(bal, { currencySymbol: settings.currencySymbol })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : null}

      {/* Saved Transactions */}
      {showTransactions ? (
        <Card variant="default">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Saved Transactions ({transactions.length})
            </h3>
            <Link
              to="/transactions"
              className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              Open full list
            </Link>
          </div>

          {sortedTransactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" aria-hidden="true" />}
              title="No transactions saved yet"
              description="Tap Add entry to log your first expense, income, or transfer."
              actionLabel="Add your first expense"
              onAction={() => openAddTransaction('expense')}
            />
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {sortedTransactions.slice(0, activeSection === 'all' ? 15 : 100).map((tx) => {
                const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                const acc = accountMap.get(tx.accountId);
                const toAcc = tx.toAccountId ? accountMap.get(tx.toAccountId) : undefined;
                const label =
                  tx.type === 'transfer'
                    ? `${acc?.name ?? 'Account'} → ${toAcc?.name ?? 'Account'}`
                    : tx.note || cat?.name || 'Transaction';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => openEditTransaction(tx)}
                    className="w-full py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-stone-50 dark:hover:bg-[#192233]/70 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {label}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                        {formatShortDate(tx.date)}
                        {cat ? ` · ${cat.name}` : ''}
                        {acc && tx.type !== 'transfer' ? ` · ${acc.name}` : ''}
                      </p>
                    </div>
                    <TransactionAmount
                      type={tx.type}
                      amount={tx.amount}
                      currencySymbol={settings.currencySymbol}
                    />
                  </button>
                );
              })}
              {activeSection === 'all' && sortedTransactions.length > 15 ? (
                <div className="pt-3 text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveSection('transactions')}
                  >
                    Show all {sortedTransactions.length} transactions
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </Card>
      ) : null}

      {/* Saved Budgets */}
      {showBudgets ? (
        <Card variant="default">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Budgets for {formatPeriodLabel(selectedPeriod, settings.monthStartDay)} ({budgetSummaries.length})
            </h3>
            <Link
              to="/budgets"
              className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              Manage budgets
            </Link>
          </div>
          {budgetSummaries.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-stone-400">
              No monthly limits set for this period yet. Total budgets across all months: {budgets.length}.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {budgetSummaries.map((item) => (
                <div
                  key={item.budget.id}
                  className="rounded-xl border border-stone-200 p-3.5 space-y-2 dark:border-stone-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      {item.category?.name ?? 'Category'}
                    </span>
                    <span className="text-xs font-medium font-ledger tabular-nums text-stone-600 dark:text-stone-300">
                      {formatPaise(item.spent, { currencySymbol: settings.currencySymbol })} /{' '}
                      {formatPaise(item.budget.limit, { currencySymbol: settings.currencySymbol })}
                    </span>
                  </div>
                  <ProgressBar
                    percentage={item.percentage}
                    status={item.status}
                    label={item.category?.name ?? 'Budget'}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* Saved Categories */}
      {showCategories ? (
        <Card variant="default">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Saved Categories ({categories.length})
            </h3>
            <Link
              to="/settings"
              className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              Customize
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <CategoryChip key={cat.id} category={cat} size="sm" />
            ))}
          </div>
        </Card>
      ) : null}

      {/* Saved Recurring Rules */}
      {showRecurring ? (
        <Card variant="default">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Recurring Rules ({recurringRules.length})
            </h3>
            <Link
              to="/settings"
              className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              Manage rules
            </Link>
          </div>
          {recurringRules.length === 0 ? (
            <EmptyState
              icon={<Repeat className="h-6 w-6" aria-hidden="true" />}
              title="No recurring rules saved"
              description="Set up rent, salary, subscriptions, or EMIs in Settings."
            />
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {recurringRules.map((rule) => {
                const cat = rule.template.categoryId
                  ? categoryMap.get(rule.template.categoryId)
                  : undefined;
                return (
                  <div
                    key={rule.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {rule.template.note || cat?.name || 'Recurring entry'}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 capitalize">
                        {rule.frequency} · Next: {formatShortDate(rule.nextDate)} ·{' '}
                        {rule.active ? 'Active' : 'Paused'}
                      </p>
                    </div>
                    <TransactionAmount
                      type={rule.template.type}
                      amount={rule.template.amount}
                      currencySymbol={settings.currencySymbol}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}
