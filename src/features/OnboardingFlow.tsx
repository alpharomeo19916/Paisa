import { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input, Select } from '../components/Input';
import { RupeeMintSeal } from '../components/MoneyVisuals';
import { useBudgetStore } from '../store/useBudgetStore';
import { AccountType } from '../types';
import { parseRupeesToPaise } from '../utils/money';

interface OnboardingAccountDraft {
  name: string;
  type: AccountType;
  openingBalanceText: string;
}

interface OnboardingBudgetDraft {
  categoryId: string;
  label: string;
  limitText: string;
}

export function OnboardingFlow() {
  const completeOnboarding = useBudgetStore((s) => s.completeOnboarding);
  const loadSampleData = useBudgetStore((s) => s.loadSampleData);
  const categories = useBudgetStore((s) => s.categories);
  const showToast = useBudgetStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [currency, setCurrency] = useState('INR');
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  const [accountDrafts, setAccountDrafts] = useState<OnboardingAccountDraft[]>([
    { name: 'Primary Bank', type: 'bank', openingBalanceText: '0' },
    { name: 'UPI Wallet', type: 'upi', openingBalanceText: '0' },
    { name: 'Cash', type: 'cash', openingBalanceText: '0' },
  ]);

  const expenseCategories = categories.filter((c) => c.kind === 'expense').slice(0, 4);
  const [budgetDrafts, setBudgetDrafts] = useState<OnboardingBudgetDraft[]>(() =>
    expenseCategories.map((c) => ({
      categoryId: c.id,
      label: c.name,
      limitText:
        c.name === 'Rent'
          ? '15000'
          : c.name === 'Food'
          ? '6000'
          : c.name === 'Groceries'
          ? '5000'
          : '3000',
    }))
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSkipAll = async () => {
    setBusy(true);
    try {
      await completeOnboarding();
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSample = async () => {
    setBusy(true);
    try {
      await loadSampleData();
      showToast({ message: 'Sample data loaded for the last 3 months', tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    setErrorMsg(null);
    const parsedAccounts: Array<{ name: string; type: AccountType; openingBalance: number }> = [];
    for (const draft of accountDrafts) {
      const trimmed = draft.name.trim();
      if (!trimmed) continue;
      const paise = parseRupeesToPaise(draft.openingBalanceText === '' ? '0' : draft.openingBalanceText);
      if (paise === null) {
        setErrorMsg(`Invalid opening balance for "${trimmed}"`);
        return;
      }
      parsedAccounts.push({
        name: trimmed,
        type: draft.type,
        openingBalance: paise,
      });
    }

    const parsedBudgets: Array<{ categoryId: string; limit: number }> = [];
    for (const b of budgetDrafts) {
      if (!b.limitText.trim()) continue;
      const paise = parseRupeesToPaise(b.limitText);
      if (paise === null || paise < 0) {
        setErrorMsg(`Invalid budget limit for "${b.label}"`);
        return;
      }
      if (paise > 0) {
        parsedBudgets.push({ categoryId: b.categoryId, limit: paise });
      }
    }

    setBusy(true);
    try {
      await completeOnboarding({
        currency,
        currencySymbol,
        accounts: parsedAccounts.length > 0 ? parsedAccounts : undefined,
        budgets: parsedBudgets.length > 0 ? parsedBudgets : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-8">
      <div className="mx-auto w-full max-w-xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <RupeeMintSeal size="md" currencySymbol={currencySymbol} />
            <span className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              BudgetBeacon
            </span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void handleSkipAll()} disabled={busy}>
            Skip setup
          </Button>
        </div>

        {/* Visual Stepper */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-stone-400">
            <span>
              Step {step} of 3 ·{' '}
              {step === 1
                ? 'Currency'
                : step === 2
                ? 'Accounts & opening balances'
                : 'Monthly budgets'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= step
                    ? 'bg-blue-700 dark:bg-blue-400'
                    : 'bg-stone-200 dark:bg-stone-800'
                }`}
              />
            ))}
          </div>
        </div>

        <Card variant="banknote" padding="lg" className="space-y-6">
          {step === 1 ? (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100 text-balance">
                  Welcome to BudgetBeacon — your calm rupee ledger
                </h1>
                <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  All your numbers stay private and synchronized. Start fresh in three quick steps
                  or explore immediately with realistic Indian sample entries.
                </p>
              </div>

              <Select
                label="Currency"
                value={currency}
                onChange={(e) => {
                  const val = e.target.value;
                  setCurrency(val);
                  setCurrencySymbol(val === 'INR' ? '₹' : val === 'USD' ? '$' : '€');
                }}
              >
                <option value="INR">Indian Rupee (₹ INR)</option>
                <option value="USD">US Dollar ($ USD)</option>
                <option value="EUR">Euro (€ EUR)</option>
              </Select>

              <div className="rounded-xl border border-stone-200/90 bg-stone-50/90 p-4 dark:border-white/[0.08] dark:bg-[#182032]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      Want to preview first?
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Loads 3 months of sample transactions, budgets, and recurring entries. Removable anytime.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleLoadSample()}
                    disabled={busy}
                  >
                    <Sparkles className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                    <span>Load sample data</span>
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <Button variant="ghost" onClick={() => void handleSkipAll()} disabled={busy}>
                  Skip
                </Button>
                <Button onClick={() => setStep(2)}>
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
                  Set up your accounts
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Enter current balances to track your total balance accurately. Negative balances
                  work for credit cards.
                </p>
              </div>

              <div className="space-y-3">
                {accountDrafts.map((acc, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pb-3 border-b border-stone-100 last:border-b-0 last:pb-0 dark:border-white/[0.07]"
                  >
                    <div className="sm:col-span-5">
                      <Input
                        label="Account name"
                        value={acc.name}
                        onChange={(e) => {
                          const next = [...accountDrafts];
                          next[idx] = { ...acc, name: e.target.value };
                          setAccountDrafts(next);
                        }}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Select
                        label="Type"
                        value={acc.type}
                        onChange={(e) => {
                          const next = [...accountDrafts];
                          next[idx] = { ...acc, type: e.target.value as AccountType };
                          setAccountDrafts(next);
                        }}
                      >
                        <option value="bank">Bank</option>
                        <option value="upi">UPI</option>
                        <option value="cash">Cash</option>
                        <option value="credit_card">Credit Card</option>
                      </Select>
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        label="Opening balance"
                        inputMode="decimal"
                        prefixNode={<span>{currencySymbol}</span>}
                        value={acc.openingBalanceText}
                        onChange={(e) => {
                          const next = [...accountDrafts];
                          next[idx] = { ...acc, openingBalanceText: e.target.value };
                          setAccountDrafts(next);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {errorMsg ? (
                <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                  {errorMsg}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-3 pt-2">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={() => setStep(3)}>
                    Skip step
                  </Button>
                  <Button onClick={() => setStep(3)}>
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
                  Set a few monthly budgets
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Budgets power your daily safe-to-spend number. Leave blank to skip any category.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {budgetDrafts.map((b, idx) => (
                  <Input
                    key={b.categoryId}
                    label={b.label}
                    inputMode="decimal"
                    prefixNode={<span>{currencySymbol}</span>}
                    value={b.limitText}
                    onChange={(e) => {
                      const next = [...budgetDrafts];
                      next[idx] = { ...b, limitText: e.target.value };
                      setBudgetDrafts(next);
                    }}
                  />
                ))}
              </div>

              {errorMsg ? (
                <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                  {errorMsg}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-3 pt-2">
                <Button variant="ghost" onClick={() => setStep(2)}>
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={() => void handleSkipAll()} disabled={busy}>
                    Skip
                  </Button>
                  <Button onClick={() => void handleFinish()} disabled={busy}>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Finish setup</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
