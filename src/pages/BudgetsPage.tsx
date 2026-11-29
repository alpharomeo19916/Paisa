import { useMemo, useState } from 'react';
import { Copy, Pencil, PiggyBank, Plus } from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { calculateBudgetSummaries } from '../logic/calculations';
import { formatPaise } from '../utils/money';
import { Budget, Category } from '../types';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { CategoryChip } from '../components/CategoryChip';
import { ProgressBar } from '../components/ProgressBar';
import { EmptyState } from '../components/EmptyState';
import { BudgetEditModal } from '../features/BudgetEditModal';

export function BudgetsPage() {
  const budgets = useBudgetStore((s) => s.budgets);
  const transactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const settings = useBudgetStore((s) => s.settings);
  const selectedPeriod = useBudgetStore((s) => s.selectedPeriod);
  const copyLastMonthBudgets = useBudgetStore((s) => s.copyLastMonthBudgets);
  const showToast = useBudgetStore((s) => s.showToast);

  const [editingTarget, setEditingTarget] = useState<{
    category: Category;
    budget: Budget | null;
  } | null>(null);

  const cs = settings.currencySymbol;

  const summaries = useMemo(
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

  const budgetedCategoryIds = useMemo(
    () => new Set(summaries.map((s) => s.budget.categoryId)),
    [summaries]
  );

  const unbudgetedCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.kind === 'expense' && !c.archived && !budgetedCategoryIds.has(c.id)
      ),
    [categories, budgetedCategoryIds]
  );

  const totals = useMemo(() => {
    const totalLimit = summaries.reduce((acc, s) => acc + s.budget.limit, 0);
    const totalSpent = summaries.reduce((acc, s) => acc + s.spent, 0);
    const totalRemaining = totalLimit - totalSpent;
    return { totalLimit, totalSpent, totalRemaining };
  }, [summaries]);

  const handleCopyLastMonth = async () => {
    const addedCount = await copyLastMonthBudgets(selectedPeriod);
    if (addedCount > 0) {
      showToast({
        message: `Copied ${addedCount} ${addedCount === 1 ? 'budget' : 'budgets'} from last month`,
        tone: 'success',
      });
    } else {
      showToast({
        message: 'No new budgets to copy from last month',
        tone: 'info',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Budgets
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Track category limits and stay within your monthly plan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <MonthSwitcher />
          <Button variant="secondary" size="md" onClick={() => void handleCopyLastMonth()}>
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>Copy last month</span>
          </Button>
        </div>
      </div>

      {/* Period Budget Totals */}
      {summaries.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card variant="default" padding="md">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Total budgeted
            </p>
            <p className="mt-1.5 font-ledger text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100">
              {formatPaise(totals.totalLimit, { currencySymbol: cs })}
            </p>
          </Card>
          <Card variant="default" padding="md">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Spent in budgets
            </p>
            <p className="mt-1.5 font-ledger text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {formatPaise(totals.totalSpent, { currencySymbol: cs })}
            </p>
          </Card>
          <Card variant="banknote" padding="md">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Amount left
            </p>
            <p
              className={`mt-1.5 font-ledger text-2xl font-bold tabular-nums ${
                totals.totalRemaining < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-blue-700 dark:text-blue-400'
              }`}
            >
              {formatPaise(totals.totalRemaining, { currencySymbol: cs })}
            </p>
          </Card>
        </div>
      ) : null}

      {/* Budget Cards Grid */}
      {summaries.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-6 w-6" />}
          title="No budgets for this period"
          description="Set a spending limit on categories below, or copy limits from last month."
          actionLabel={
            unbudgetedCategories[0] ? `Set ${unbudgetedCategories[0].name} budget` : undefined
          }
          onAction={
            unbudgetedCategories[0]
              ? () => setEditingTarget({ category: unbudgetedCategories[0], budget: null })
              : undefined
          }
          secondaryActionLabel="Copy last month"
          onSecondaryAction={() => void handleCopyLastMonth()}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {summaries.map((item) => {
            const cat = item.category;
            if (!cat) return null;
            return (
              <Card key={item.budget.id} variant="default" padding="md" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <CategoryChip category={cat} />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingTarget({ category: cat, budget: item.budget })}
                    aria-label={`Edit ${cat.name} limit`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Set limit</span>
                  </Button>
                </div>

                <ProgressBar
                  percentage={item.percentage}
                  status={item.status}
                  label={`${cat.name} budget progress`}
                />

                <div className="ledger-rule pt-3 grid grid-cols-3 gap-2 text-xs font-ledger tabular-nums">
                  <div>
                    <p className="font-sans text-stone-500 dark:text-stone-400">Spent</p>
                    <p className="mt-0.5 font-semibold text-stone-900 dark:text-stone-100">
                      {formatPaise(item.spent, { currencySymbol: cs })}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-stone-500 dark:text-stone-400">Limit</p>
                    <p className="mt-0.5 font-semibold text-stone-900 dark:text-stone-100">
                      {formatPaise(item.budget.limit, { currencySymbol: cs })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-sans text-stone-500 dark:text-stone-400">
                      {item.remaining < 0 ? 'Over by' : 'Left'}
                    </p>
                    <p
                      className={`mt-0.5 font-semibold ${
                        item.remaining < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {formatPaise(Math.abs(item.remaining), { currencySymbol: cs })}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Unbudgeted Categories */}
      {unbudgetedCategories.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Add limit to a category
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {unbudgetedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setEditingTarget({ category: cat, budget: null })}
                className="min-h-[56px] flex items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white px-4 py-3 text-left hover:border-blue-600 hover:bg-blue-50/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:border-white/[0.08] dark:bg-[#111724] dark:hover:border-blue-400 dark:hover:bg-blue-950/30"
              >
                <CategoryChip category={cat} size="sm" />
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Set limit</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <BudgetEditModal
        isOpen={Boolean(editingTarget)}
        onClose={() => setEditingTarget(null)}
        category={editingTarget?.category ?? null}
        existingBudget={editingTarget?.budget ?? null}
        month={selectedPeriod}
      />
    </div>
  );
}
