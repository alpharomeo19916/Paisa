import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Trash2 } from 'lucide-react';
import { SheetModal } from '../components/SheetModal';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { useBudgetStore } from '../store/useBudgetStore';
import { budgetLimitSchema } from '../logic/validation';
import { Budget, Category } from '../types';
import { paiseToRupeeInput, parseRupeesToPaise } from '../utils/money';

type BudgetFormValues = z.infer<typeof budgetLimitSchema>;

interface BudgetEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  existingBudget: Budget | null;
  month: string;
}

export function BudgetEditModal({
  isOpen,
  onClose,
  category,
  existingBudget,
  month,
}: BudgetEditModalProps) {
  const upsertBudget = useBudgetStore((s) => s.upsertBudget);
  const deleteBudget = useBudgetStore((s) => s.deleteBudget);
  const showToast = useBudgetStore((s) => s.showToast);
  const currencySymbol = useBudgetStore((s) => s.settings.currencySymbol);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetLimitSchema) as never,
    defaultValues: { limitText: '' },
  });

  useEffect(() => {
    if (!isOpen) return;
    reset({
      limitText: existingBudget ? paiseToRupeeInput(existingBudget.limit) : '',
    });
  }, [isOpen, existingBudget, reset]);

  if (!category) return null;

  const onSubmit = async (values: BudgetFormValues) => {
    const paise = parseRupeesToPaise(values.limitText);
    if (!paise || paise <= 0) return;
    await upsertBudget(category.id, month, paise);
    showToast({ message: `Budget saved for ${category.name}`, tone: 'success' });
    onClose();
  };

  const handleRemove = async () => {
    if (!existingBudget) return;
    await deleteBudget(existingBudget.id);
    showToast({ message: `Removed budget for ${category.name}`, tone: 'info' });
    onClose();
  };

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={`${category.name} budget`}
      subtitle={`Monthly limit for ${month}`}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Monthly limit"
          inputMode="decimal"
          autoFocus
          placeholder="e.g. 8000"
          className="text-lg font-semibold tabular-nums"
          prefixNode={<span>{currencySymbol}</span>}
          error={errors.limitText?.message}
          {...register('limitText')}
        />

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <Button type="submit" fullWidth disabled={isSubmitting}>
            Save limit
          </Button>
          {existingBudget ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => void handleRemove()}
              className="sm:w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Remove</span>
            </Button>
          ) : null}
        </div>
      </form>
    </SheetModal>
  );
}
