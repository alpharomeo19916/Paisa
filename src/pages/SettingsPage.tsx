import React, { useMemo, useRef, useState } from 'react';
import {
  ArchiveRestore,
  Download,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { calculateAllAccountBalances } from '../logic/calculations';
import { validateBackupJson } from '../logic/validation';
import { buildTransactionsCsv, downloadTextFile } from '../utils/csv';
import { formatPaise } from '../utils/money';
import { getAccountIcon, getAccountTypeLabel } from '../utils/icons';
import { getTodayLocal } from '../utils/date';
import { Account, Category, RecurringRule } from '../types';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { CategoryChip } from '../components/CategoryChip';
import { SheetModal } from '../components/SheetModal';
import { AccountModal } from '../features/AccountModal';
import { CategoryModal } from '../features/CategoryModal';
import { RecurringRuleModal } from '../features/RecurringRuleModal';
import { ReassignArchiveModal } from '../features/ReassignArchiveModal';

export function SettingsPage() {
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const transactions = useBudgetStore((s) => s.transactions);
  const budgets = useBudgetStore((s) => s.budgets);
  const recurringRules = useBudgetStore((s) => s.recurringRules);
  const settings = useBudgetStore((s) => s.settings);

  const updateSettings = useBudgetStore((s) => s.updateSettings);
  const setTheme = useBudgetStore((s) => s.setTheme);
  const archiveAccount = useBudgetStore((s) => s.archiveAccount);
  const unarchiveAccount = useBudgetStore((s) => s.unarchiveAccount);
  const reassignAndDeleteAccount = useBudgetStore((s) => s.reassignAndDeleteAccount);
  const deleteUnusedAccount = useBudgetStore((s) => s.deleteUnusedAccount);

  const archiveCategory = useBudgetStore((s) => s.archiveCategory);
  const unarchiveCategory = useBudgetStore((s) => s.unarchiveCategory);
  const reassignAndDeleteCategory = useBudgetStore((s) => s.reassignAndDeleteCategory);
  const deleteUnusedCategory = useBudgetStore((s) => s.deleteUnusedCategory);

  const toggleRecurringRule = useBudgetStore((s) => s.toggleRecurringRule);
  const deleteRecurringRule = useBudgetStore((s) => s.deleteRecurringRule);

  const loadSampleData = useBudgetStore((s) => s.loadSampleData);
  const removeSampleData = useBudgetStore((s) => s.removeSampleData);
  const exportBackup = useBudgetStore((s) => s.exportBackup);
  const restoreBackup = useBudgetStore((s) => s.restoreBackup);
  const resetAllData = useBudgetStore((s) => s.resetAllData);
  const showToast = useBudgetStore((s) => s.showToast);

  const [accountModalState, setAccountModalState] = useState<{
    open: boolean;
    editing: Account | null;
  }>({ open: false, editing: null });

  const [categoryModalState, setCategoryModalState] = useState<{
    open: boolean;
    editing: Category | null;
  }>({ open: false, editing: null });

  const [recurringModalState, setRecurringModalState] = useState<{
    open: boolean;
    editing: RecurringRule | null;
  }>({ open: false, editing: null });

  const [reassignTarget, setReassignTarget] = useState<{
    entityType: 'account' | 'category';
    id: string;
    name: string;
    usageCount: number;
    kind?: 'income' | 'expense';
  } | null>(null);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const restoreFileInputRef = useRef<HTMLInputElement | null>(null);

  const cs = settings.currencySymbol;
  const accountBalances = useMemo(
    () => calculateAllAccountBalances(accounts, transactions),
    [accounts, transactions]
  );

  const activeAccounts = useMemo(() => accounts.filter((a) => !a.archived), [accounts]);
  const archivedAccounts = useMemo(() => accounts.filter((a) => a.archived), [accounts]);

  const activeCategories = useMemo(() => categories.filter((c) => !c.archived), [categories]);
  const archivedCategories = useMemo(() => categories.filter((c) => c.archived), [categories]);

  const hasSampleData = useMemo(
    () =>
      transactions.some((t) => t.isSample || t.id.startsWith('sample-')) ||
      accounts.some((a) => a.id.startsWith('sample-')) ||
      budgets.some((b) => b.id.startsWith('sample-')),
    [transactions, accounts, budgets]
  );

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const handleDeleteAccountClick = async (acc: Account) => {
    if (activeAccounts.length <= 1) {
      showToast({ message: 'Keep at least one active account', tone: 'error' });
      return;
    }
    const usageCount =
      transactions.filter((t) => t.accountId === acc.id || t.toAccountId === acc.id).length +
      recurringRules.filter(
        (r) => r.template.accountId === acc.id || r.template.toAccountId === acc.id
      ).length;

    if (usageCount === 0) {
      await deleteUnusedAccount(acc.id);
      showToast({ message: `${acc.name} deleted`, tone: 'info' });
      return;
    }

    setReassignTarget({
      entityType: 'account',
      id: acc.id,
      name: acc.name,
      usageCount,
    });
  };

  const handleDeleteCategoryClick = async (cat: Category) => {
    const sameKindActive = activeCategories.filter((c) => c.kind === cat.kind);
    if (sameKindActive.length <= 1) {
      showToast({
        message: `Keep at least one active ${cat.kind} category`,
        tone: 'error',
      });
      return;
    }

    const usageCount =
      transactions.filter((t) => t.categoryId === cat.id).length +
      budgets.filter((b) => b.categoryId === cat.id).length +
      recurringRules.filter((r) => r.template.categoryId === cat.id).length;

    if (usageCount === 0) {
      await deleteUnusedCategory(cat.id);
      showToast({ message: `${cat.name} deleted`, tone: 'info' });
      return;
    }

    setReassignTarget({
      entityType: 'category',
      id: cat.id,
      name: cat.name,
      usageCount,
      kind: cat.kind,
    });
  };

  const replacementOptions = useMemo(() => {
    if (!reassignTarget) return [];
    if (reassignTarget.entityType === 'account') {
      return activeAccounts
        .filter((a) => a.id !== reassignTarget.id)
        .map((a) => ({ id: a.id, label: a.name }));
    }
    return activeCategories
      .filter((c) => c.id !== reassignTarget.id && c.kind === reassignTarget.kind)
      .map((c) => ({ id: c.id, label: c.name }));
  }, [reassignTarget, activeAccounts, activeCategories]);

  const handleExportJson = () => {
    const payload = exportBackup();
    downloadTextFile(
      `budgetbeacon-backup-${getTodayLocal()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    showToast({ message: 'JSON backup downloaded', tone: 'success' });
  };

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(transactions, accounts, categories);
    downloadTextFile(`budgetbeacon-transactions-${getTodayLocal()}.csv`, csv, 'text/csv;charset=utf-8');
    showToast({ message: 'CSV exported', tone: 'success' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setRestoreError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const text = await file.text();
    const validation = validateBackupJson(text);
    if (!validation.ok) {
      setRestoreError(validation.error);
      showToast({ message: 'Backup validation failed', tone: 'error' });
      return;
    }

    await restoreBackup(validation.data);
    showToast({ message: 'Backup restored successfully', tone: 'success' });
  };

  const handleConfirmReset = async () => {
    await resetAllData();
    setResetConfirmOpen(false);
    showToast({ message: 'All data has been reset', tone: 'info' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          Settings
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Manage accounts, categories, recurring rules, preferences, and backups.
        </p>
      </div>

      {/* Preferences */}
      <Card variant="default" padding="md" className="space-y-4">
        <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">Preferences</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="setting-currency"
              className="block text-sm font-medium text-stone-700 dark:text-stone-200"
            >
              Currency
            </label>
            <select
              id="setting-currency"
              value={settings.currency}
              onChange={(e) => {
                const currency = e.target.value;
                const currencySymbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
                void updateSettings({ currency, currencySymbol });
              }}
              className="w-full min-h-[44px] rounded-xl border border-stone-200 bg-white px-3.5 text-sm text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
            >
              <option value="INR">Indian Rupee (₹ INR)</option>
              <option value="USD">US Dollar ($ USD)</option>
              <option value="EUR">Euro (€ EUR)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-month-start"
              className="block text-sm font-medium text-stone-700 dark:text-stone-200"
            >
              Month start day
            </label>
            <select
              id="setting-month-start"
              value={settings.monthStartDay}
              onChange={(e) => void updateSettings({ monthStartDay: Number(e.target.value) })}
              className="w-full min-h-[44px] rounded-xl border border-stone-200 bg-white px-3.5 text-sm text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-100"
            >
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                <option key={day} value={day}>
                  Day {day} of month
                </option>
              ))}
            </select>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Shorter months use their last day automatically.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-stone-700 dark:text-stone-200">
              Theme
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-stone-100 p-1 dark:bg-[#192233]">
              <button
                type="button"
                aria-pressed={settings.theme === 'light'}
                onClick={() => void setTheme('light')}
                className={`min-h-[38px] flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-white text-stone-900 shadow-sm dark:bg-[#121824] dark:text-stone-100'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <Sun className="h-4 w-4" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                aria-pressed={settings.theme === 'dark'}
                onClick={() => void setTheme('dark')}
                className={`min-h-[38px] flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-white text-stone-900 shadow-sm dark:bg-[#121824] dark:text-stone-100'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <Moon className="h-4 w-4" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Accounts */}
      <Card variant="default" padding="none">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">Accounts</h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Cash, bank accounts, UPI wallets, and credit cards
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setAccountModalState({ open: true, editing: null })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add account</span>
          </Button>
        </div>

        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          {activeAccounts.map((acc) => {
            const Icon = getAccountIcon(acc.type);
            const bal = accountBalances[acc.id] ?? acc.openingBalance;
            return (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0 dark:bg-[#192233] dark:text-stone-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                      {acc.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      {getAccountTypeLabel(acc.type)} · Balance{' '}
                      {formatPaise(bal, { currencySymbol: cs })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit account ${acc.name}`}
                    onClick={() => setAccountModalState({ open: true, editing: acc })}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete account ${acc.name}`}
                    onClick={() => void handleDeleteAccountClick(acc)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {archivedAccounts.length > 0 ? (
          <div className="border-t border-stone-100 px-5 py-3 bg-stone-50/70 dark:border-stone-800 dark:bg-[#192233]/50 space-y-2">
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              Archived accounts
            </p>
            {archivedAccounts.map((acc) => (
              <div key={acc.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-stone-600 dark:text-stone-300">
                  {acc.name} · {formatPaise(accountBalances[acc.id] ?? 0, { currencySymbol: cs })}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void unarchiveAccount(acc.id)}
                >
                  <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore</span>
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      {/* Recurring Entries */}
      <Card variant="default" padding="none">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Recurring entries
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Rent, salary, subscriptions, and EMIs
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setRecurringModalState({ open: true, editing: null })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add recurring</span>
          </Button>
        </div>

        {recurringRules.length === 0 ? (
          <div className="px-5 py-6 text-sm text-stone-500 dark:text-stone-400">
            No recurring rules yet. Add rent, salary, or monthly bills so they are logged
            automatically when due.
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {recurringRules.map((rule) => {
              const cat = rule.template.categoryId
                ? categoryMap.get(rule.template.categoryId)
                : undefined;
              const acc = accountMap.get(rule.template.accountId);
              const title = rule.template.note || cat?.name || 'Recurring entry';

              return (
                <div
                  key={rule.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                        {title}
                      </p>
                      {!rule.active ? (
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                          (Paused)
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      {formatPaise(rule.template.amount, { currencySymbol: cs })} ·{' '}
                      {rule.frequency} (day {rule.anchorDay}) · Next: {rule.nextDate} ·{' '}
                      {acc?.name ?? 'Account'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={rule.active ? `Pause ${title}` : `Resume ${title}`}
                      onClick={() => void toggleRecurringRule(rule.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
                    >
                      {rule.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${title}`}
                      onClick={() => setRecurringModalState({ open: true, editing: rule })}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${title}`}
                      onClick={() => void deleteRecurringRule(rule.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Categories */}
      <Card variant="default" padding="none">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Categories
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Customize icons and colours for expenses and income
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setCategoryModalState({ open: true, editing: null })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add category</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px sm:bg-stone-100 dark:sm:bg-stone-800">
          {activeCategories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 px-5 py-3 bg-white dark:bg-[#121824]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <CategoryChip category={cat} size="sm" />
                <span className="text-xs text-stone-500 dark:text-stone-400 capitalize">
                  · {cat.kind}
                </span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  aria-label={`Edit category ${cat.name}`}
                  onClick={() => setCategoryModalState({ open: true, editing: cat })}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete category ${cat.name}`}
                  onClick={() => void handleDeleteCategoryClick(cat)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {archivedCategories.length > 0 ? (
          <div className="border-t border-stone-100 px-5 py-3 bg-stone-50/70 dark:border-stone-800 dark:bg-[#192233]/50 space-y-2">
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              Archived categories
            </p>
            <div className="flex flex-wrap gap-3">
              {archivedCategories.map((cat) => (
                <div key={cat.id} className="flex items-center gap-2 text-sm">
                  <span className="text-stone-600 dark:text-stone-300">{cat.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void unarchiveCategory(cat.id)}
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      {/* Data, Backup & Sample Data */}
      <Card variant="default" padding="md" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Data & backups
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            All data is stored locally in IndexedDB inside this browser. Export backups regularly.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={handleExportJson}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>JSON backup</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() => restoreFileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Restore JSON</span>
          </Button>
          <input
            ref={restoreFileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleRestoreFile(e)}
          />

          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>

          {!hasSampleData ? (
            <Button
              variant="secondary"
              onClick={async () => {
                await loadSampleData();
                showToast({ message: 'Sample data loaded', tone: 'success' });
              }}
            >
              <Sparkles className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Load sample data</span>
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={async () => {
                await removeSampleData();
                showToast({ message: 'Sample data removed', tone: 'info' });
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Remove sample data</span>
            </Button>
          )}

          <Button variant="danger" onClick={() => setResetConfirmOpen(true)}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset all data</span>
          </Button>
        </div>

        {restoreError ? (
          <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
            {restoreError}
          </p>
        ) : null}
      </Card>

      {/* Modals */}
      <AccountModal
        isOpen={accountModalState.open}
        onClose={() => setAccountModalState({ open: false, editing: null })}
        editingAccount={accountModalState.editing}
      />

      <CategoryModal
        isOpen={categoryModalState.open}
        onClose={() => setCategoryModalState({ open: false, editing: null })}
        editingCategory={categoryModalState.editing}
      />

      <RecurringRuleModal
        isOpen={recurringModalState.open}
        onClose={() => setRecurringModalState({ open: false, editing: null })}
        editingRule={recurringModalState.editing}
      />

      {reassignTarget ? (
        <ReassignArchiveModal
          isOpen={Boolean(reassignTarget)}
          onClose={() => setReassignTarget(null)}
          entityType={reassignTarget.entityType}
          entityName={reassignTarget.name}
          usageCount={reassignTarget.usageCount}
          replacementOptions={replacementOptions}
          onArchive={async () => {
            if (reassignTarget.entityType === 'account') {
              await archiveAccount(reassignTarget.id);
            } else {
              await archiveCategory(reassignTarget.id);
            }
            showToast({ message: `${reassignTarget.name} archived`, tone: 'info' });
          }}
          onReassignAndDelete={async (targetId) => {
            if (reassignTarget.entityType === 'account') {
              await reassignAndDeleteAccount(reassignTarget.id, targetId);
            } else {
              await reassignAndDeleteCategory(reassignTarget.id, targetId);
            }
            showToast({ message: `${reassignTarget.name} reassigned and deleted`, tone: 'info' });
          }}
        />
      ) : null}

      <SheetModal
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset all data?"
        subtitle="This permanently clears your accounts, transactions, budgets, and recurring rules."
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-600 dark:text-stone-300">
            Consider downloading a JSON backup first. This action cannot be undone.
          </p>
          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setResetConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              fullWidth
              onClick={() => void handleConfirmReset()}
            >
              Yes, reset everything
            </Button>
          </div>
        </div>
      </SheetModal>
    </div>
  );
}
