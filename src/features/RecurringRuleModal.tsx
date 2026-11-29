import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SheetModal } from '../components/SheetModal';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { useBudgetStore } from '../store/useBudgetStore';
import { recurringRuleFormSchema } from '../logic/validation';
import { RecurringRule, TransactionType } from '../types';
import { getTodayLocal, parseLocalDate } from '../utils/date';
import { paiseToRupeeInput, parseRupeesToPaise } from '../utils/money';

type RecurringFormValues = z.infer<typeof recurringRuleFormSchema>;

interface RecurringRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingRule: RecurringRule | null;
}

export function RecurringRuleModal({
  isOpen,
  onClose,
  editingRule,
}: RecurringRuleModalProps) {
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const settings = useBudgetStore((s) => s.settings);
  const saveRecurringRule = useBudgetStore((s) => s.saveRecurringRule);
  const showToast = useBudgetStore((s) => s.showToast);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.archived || a.id === editingRule?.template.accountId),
    [accounts, editingRule]
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RecurringFormValues>({
    resolver: zodResolver(recurringRuleFormSchema) as never,
    defaultValues: {
      type: 'expense',
      amountText: '',
      accountId: activeAccounts[0]?.id ?? '',
      toAccountId: '',
      categoryId: '',
      note: '',
      frequency: 'monthly',
      anchorDay: 1,
      nextDate: getTodayLocal(),
      active: true,
    },
  });

  const currentType = watch('type');
  const currentAccountId = watch('accountId');

  const filteredCategories = useMemo(
    () =>
      currentType === 'transfer'
        ? []
        : categories.filter((c) => c.kind === currentType && !c.archived),
    [categories, currentType]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (editingRule) {
      reset({
        type: editingRule.template.type,
        amountText: paiseToRupeeInput(editingRule.template.amount),
        accountId: editingRule.template.accountId,
        toAccountId: editingRule.template.toAccountId ?? '',
        categoryId: editingRule.template.categoryId ?? '',
        note: editingRule.template.note,
        frequency: editingRule.frequency,
        anchorDay: editingRule.anchorDay,
        nextDate: editingRule.nextDate,
        active: editingRule.active,
      });
    } else {
      const today = getTodayLocal();
      const { day } = parseLocalDate(today);
      const defaultCats = categories.filter((c) => c.kind === 'expense' && !c.archived);
      const defaultAcc = activeAccounts.some((a) => a.id === settings.lastUsedAccountId)
        ? settings.lastUsedAccountId!
        : activeAccounts[0]?.id ?? '';
      reset({
        type: 'expense',
        amountText: '',
        accountId: defaultAcc,
        toAccountId: activeAccounts.find((a) => a.id !== defaultAcc)?.id ?? '',
        categoryId: defaultCats[0]?.id ?? '',
        note: '',
        frequency: 'monthly',
        anchorDay: day,
        nextDate: today,
        active: true,
      });
    }
  }, [isOpen, editingRule, categories, activeAccounts, settings.lastUsedAccountId, reset]);

  const handleTypeChange = (nextType: TransactionType) => {
    setValue('type', nextType);
    if (nextType === 'transfer') {
      setValue('categoryId', '');
      setValue('toAccountId', activeAccounts.find((a) => a.id !== currentAccountId)?.id ?? '');
    } else {
      const cats = categories.filter((c) => c.kind === nextType && !c.archived);
      setValue('categoryId', cats[0]?.id ?? '');
    }
  };

  const onSubmit = async (values: RecurringFormValues) => {
    const amountPaise = parseRupeesToPaise(values.amountText);
    if (!amountPaise || amountPaise <= 0) return;

    await saveRecurringRule(
      {
        template: {
          type: values.type,
          amount: amountPaise,
          accountId: values.accountId,
          toAccountId: values.type === 'transfer' ? values.toAccountId : undefined,
          categoryId: values.type === 'transfer' ? undefined : values.categoryId,
          note: (values.note ?? '').trim(),
        },
        frequency: values.frequency,
        anchorDay: values.anchorDay,
        nextDate: values.nextDate,
        active: values.active,
      },
      editingRule?.id
    );
    showToast({
      message: editingRule ? 'Recurring item updated' : 'Recurring item saved',
      tone: 'success',
    });
    onClose();
  };

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={editingRule ? 'Edit recurring entry' : 'New recurring entry'}
      subtitle="Automatically creates transactions when due"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div
          role="group"
          aria-label="Recurring transaction type"
          className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-[#192233]"
        >
          {(['expense', 'income', 'transfer'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={currentType === t}
              onClick={() => handleTypeChange(t)}
              className={`min-h-[40px] rounded-lg text-sm font-medium capitalize transition-colors cursor-pointer ${
                currentType === t
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-[#121824] dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <Input
          label="Amount"
          inputMode="decimal"
          placeholder="0.00"
          prefixNode={<span>{settings.currencySymbol}</span>}
          error={errors.amountText?.message}
          {...register('amountText')}
        />

        {currentType !== 'transfer' ? (
          <Select label="Category" error={errors.categoryId?.message} {...register('categoryId')}>
            <option value="">Select category</option>
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        ) : null}

        <div className={`grid gap-3 ${currentType === 'transfer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          <Select
            label={currentType === 'transfer' ? 'From account' : 'Account'}
            error={errors.accountId?.message}
            {...register('accountId')}
          >
            {activeAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </Select>

          {currentType === 'transfer' ? (
            <Select
              label="To account"
              error={errors.toAccountId?.message}
              {...register('toAccountId')}
            >
              <option value="">Select destination</option>
              {activeAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>

        <Input
          label="Note"
          placeholder="e.g. Apartment Rent, Monthly Salary"
          error={errors.note?.message}
          {...register('note')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select label="Frequency" error={errors.frequency?.message} {...register('frequency')}>
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
            <option value="daily">Daily</option>
            <option value="yearly">Yearly</option>
          </Select>

          <Input
            label="Anchor day (1–31)"
            type="number"
            min={1}
            max={31}
            hint="For 31st, uses month end"
            error={errors.anchorDay?.message}
            {...register('anchorDay')}
          />

          <Input
            label="Next date"
            type="date"
            error={errors.nextDate?.message}
            {...register('nextDate')}
          />
        </div>

        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            className="h-5 w-5 rounded border-stone-300 text-blue-700 focus:ring-blue-600 dark:border-stone-600 dark:text-blue-400 dark:focus:ring-blue-400"
            {...register('active')}
          />
          <span className="text-sm font-medium text-stone-700 dark:text-stone-200">
            Active (create entries automatically when due)
          </span>
        </label>

        <div className="pt-2 flex gap-2.5">
          <Button type="button" variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" fullWidth disabled={isSubmitting}>
            {editingRule ? 'Save changes' : 'Save recurring'}
          </Button>
        </div>
      </form>
    </SheetModal>
  );
}
