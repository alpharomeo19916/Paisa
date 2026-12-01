import { useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { SheetModal } from '../components/SheetModal';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { CategoryChip } from '../components/CategoryChip';
import { useBudgetStore } from '../store/useBudgetStore';
import { transactionFormSchema, TransactionFormValues } from '../logic/validation';
import { getTodayLocal } from '../utils/date';
import { paiseToRupeeInput, parseRupeesToPaise } from '../utils/money';
import { TransactionType } from '../types';

export function TransactionModal() {
  const { isOpen, editingTransaction, defaultType } = useBudgetStore((s) => s.transactionModal);
  const closeTransactionModal = useBudgetStore((s) => s.closeTransactionModal);
  const saveTransaction = useBudgetStore((s) => s.saveTransaction);
  const deleteTransaction = useBudgetStore((s) => s.deleteTransaction);
  const showToast = useBudgetStore((s) => s.showToast);
  const accounts = useBudgetStore((s) => s.accounts);
  const categories = useBudgetStore((s) => s.categories);
  const settings = useBudgetStore((s) => s.settings);

  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const submitModeRef = useRef<'close' | 'another'>('close');

  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.archived || a.id === editingTransaction?.accountId || a.id === editingTransaction?.toAccountId),
    [accounts, editingTransaction]
  );

  const defaultAccountId = useMemo(() => {
    if (editingTransaction?.accountId) return editingTransaction.accountId;
    if (
      settings.lastUsedAccountId &&
      activeAccounts.some((a) => a.id === settings.lastUsedAccountId)
    ) {
      return settings.lastUsedAccountId;
    }
    return activeAccounts[0]?.id ?? '';
  }, [editingTransaction, settings.lastUsedAccountId, activeAccounts]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema) as never,
    defaultValues: {
      type: defaultType,
      amountText: '',
      accountId: defaultAccountId,
      toAccountId: '',
      categoryId: '',
      date: getTodayLocal(),
      note: '',
    },
  });

  const currentType = watch('type');
  const selectedCategoryId = watch('categoryId');
  const selectedAccountId = watch('accountId');

  const filteredCategories = useMemo(() => {
    if (currentType === 'transfer') return [];
    return categories.filter(
      (c) => c.kind === currentType && (!c.archived || c.id === editingTransaction?.categoryId)
    );
  }, [categories, currentType, editingTransaction]);

  // Reset form when modal opens or editingTransaction changes
  useEffect(() => {
    if (!isOpen) return;

    if (editingTransaction) {
      reset({
        type: editingTransaction.type,
        amountText: paiseToRupeeInput(editingTransaction.amount),
        accountId: editingTransaction.accountId,
        toAccountId: editingTransaction.toAccountId ?? '',
        categoryId: editingTransaction.categoryId ?? '',
        date: editingTransaction.date,
        note: editingTransaction.note ?? '',
      });
    } else {
      const initialType = defaultType;
      const initialCats = categories.filter((c) => c.kind === initialType && !c.archived);
      const secondAcc = activeAccounts.find((a) => a.id !== defaultAccountId)?.id ?? '';
      reset({
        type: initialType,
        amountText: '',
        accountId: defaultAccountId,
        toAccountId: secondAcc,
        categoryId: initialType === 'transfer' ? '' : (initialCats[0]?.id ?? ''),
        date: getTodayLocal(),
        note: '',
      });
    }

    // Focus amount field immediately so numeric keypad opens fast
    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [isOpen, editingTransaction, defaultType, defaultAccountId, categories, activeAccounts, reset]);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setValue('type', nextType, { shouldValidate: false });
    if (nextType === 'transfer') {
      const otherAccount = activeAccounts.find((a) => a.id !== selectedAccountId)?.id ?? '';
      setValue('toAccountId', otherAccount, { shouldValidate: false });
      setValue('categoryId', '', { shouldValidate: false });
    } else {
      const matchingCats = categories.filter((c) => c.kind === nextType && !c.archived);
      const currentValid = matchingCats.some((c) => c.id === selectedCategoryId);
      if (!currentValid) {
        setValue('categoryId', matchingCats[0]?.id ?? '', { shouldValidate: false });
      }
    }
  };

  const onSubmit = async (values: TransactionFormValues) => {
    const amountPaise = parseRupeesToPaise(values.amountText);
    if (!amountPaise || amountPaise <= 0) return;

    await saveTransaction(
      {
        type: values.type,
        amount: amountPaise,
        accountId: values.accountId,
        toAccountId: values.type === 'transfer' ? values.toAccountId : undefined,
        categoryId: values.type === 'transfer' ? undefined : values.categoryId,
        date: values.date,
        note: (values.note ?? '').trim(),
        recurringId: editingTransaction?.recurringId,
      },
      editingTransaction?.id
    );

    if (submitModeRef.current === 'another' && !editingTransaction) {
      showToast({ message: 'Saved. Add another entry.', tone: 'success' }, 2500);
      reset({
        type: values.type,
        amountText: '',
        accountId: values.accountId,
        toAccountId: values.toAccountId ?? '',
        categoryId: values.categoryId ?? '',
        date: values.date,
        note: '',
      });
      setTimeout(() => amountInputRef.current?.focus(), 40);
    } else {
      showToast(
        {
          message: editingTransaction ? 'Transaction updated' : 'Transaction saved',
          tone: 'success',
        },
        2500
      );
      closeTransactionModal();
    }
  };

  const handleDelete = async () => {
    if (!editingTransaction) return;
    const id = editingTransaction.id;
    closeTransactionModal();
    await deleteTransaction(id);
  };

  const { ref: amountRegisterRef, ...amountRegisterProps } = register('amountText');

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={closeTransactionModal}
      title={editingTransaction ? 'Edit transaction' : 'Add transaction'}
      maxWidthClass="md:max-w-xl"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-3.5"
        noValidate
      >
        {/* Type Segmented Control */}
        <div
          role="group"
          aria-label="Transaction type"
          className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-[#192233]"
        >
          {(
            [
              { id: 'expense', label: 'Expense' },
              { id: 'income', label: 'Income' },
              { id: 'transfer', label: 'Transfer' },
            ] as const
          ).map((item) => {
            const active = currentType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleTypeSwitch(item.id)}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                  active
                    ? 'bg-white text-stone-900 shadow-sm dark:bg-[#121824] dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Amount (focused first, numeric keypad) */}
        <Input
          label="Amount"
          inputMode="decimal"
          placeholder="0.00"
          autoFocus
          className="text-xl font-semibold tabular-nums"
          prefixNode={<span className="text-base font-semibold">{settings.currencySymbol}</span>}
          error={errors.amountText?.message}
          {...amountRegisterProps}
          ref={(el) => {
            amountRegisterRef(el);
            amountInputRef.current = el;
          }}
        />

        {/* Category Picker (for expense/income) */}
        {currentType !== 'transfer' ? (
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-stone-700 dark:text-stone-200">
                Category
              </span>
              {errors.categoryId?.message ? (
                <span role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.categoryId.message}
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-40 sm:max-h-56 overflow-y-auto overflow-x-hidden -mx-1.5 px-1.5 py-1.5">
              {filteredCategories.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  category={cat}
                  size="sm"
                  selected={selectedCategoryId === cat.id}
                  onClick={() => setValue('categoryId', cat.id, { shouldValidate: true })}
                />
              ))}
            </div>
          </div>
        ) : null}

        {/* Account & Destination Account */}
        <div className={`grid gap-3 ${currentType === 'transfer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          <Select
            label={currentType === 'transfer' ? 'From account' : 'Account'}
            error={errors.accountId?.message}
            {...register('accountId')}
          >
            <option value="">Select account</option>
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

        {/* Date & Note */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Date"
            type="date"
            error={errors.date?.message}
            {...register('date')}
          />
          <Input
            label="Note"
            type="text"
            placeholder="Optional (e.g. Lunch, Metro)"
            error={errors.note?.message}
            {...register('note')}
          />
        </div>

        {/* Actions */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <Button
            type="submit"
            fullWidth
            disabled={isSubmitting}
            onClick={() => {
              submitModeRef.current = 'close';
            }}
          >
            {editingTransaction ? 'Save changes' : 'Save'}
          </Button>

          {!editingTransaction ? (
            <Button
              type="submit"
              variant="secondary"
              fullWidth
              disabled={isSubmitting}
              onClick={() => {
                submitModeRef.current = 'another';
              }}
            >
              Save and add another
            </Button>
          ) : (
            <Button
              type="button"
              variant="danger"
              onClick={() => void handleDelete()}
              className="sm:w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete</span>
            </Button>
          )}
        </div>
      </form>
    </SheetModal>
  );
}
