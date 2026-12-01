import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SheetModal } from '../components/SheetModal';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { useBudgetStore } from '../store/useBudgetStore';
import { categoryFormSchema, CategoryFormValues } from '../logic/validation';
import { Category } from '../types';
import {
  AVAILABLE_CATEGORY_COLOURS,
  AVAILABLE_CATEGORY_ICONS,
  getCategoryIcon,
} from '../utils/icons';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCategory: Category | null;
}

export function CategoryModal({ isOpen, onClose, editingCategory }: CategoryModalProps) {
  const saveCategory = useBudgetStore((s) => s.saveCategory);
  const showToast = useBudgetStore((s) => s.showToast);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema) as never,
    defaultValues: {
      name: '',
      kind: 'expense',
      icon: 'utensils',
      colour: '#2563EB',
    },
  });

  const selectedIcon = watch('icon');
  const selectedColour = watch('colour');

  useEffect(() => {
    if (!isOpen) return;
    if (editingCategory) {
      reset({
        name: editingCategory.name,
        kind: editingCategory.kind,
        icon: editingCategory.icon,
        colour: editingCategory.colour,
      });
    } else {
      reset({
        name: '',
        kind: 'expense',
        icon: 'utensils',
        colour: '#2563EB',
      });
    }
  }, [isOpen, editingCategory, reset]);

  const onSubmit = async (values: CategoryFormValues) => {
    await saveCategory(
      {
        name: values.name.trim(),
        kind: values.kind,
        icon: values.icon,
        colour: values.colour,
      },
      editingCategory?.id
    );
    showToast({
      message: editingCategory ? 'Category updated' : 'Category created',
      tone: 'success',
    });
    onClose();
  };

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={editingCategory ? 'Edit category' : 'New category'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Category name"
          placeholder="e.g. Subscriptions, Freelance"
          error={errors.name?.message}
          {...register('name')}
        />

        <Select
          label="Kind"
          disabled={Boolean(editingCategory)}
          error={errors.kind?.message}
          {...register('kind')}
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </Select>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-stone-700 dark:text-stone-200">
            Colour
          </span>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_CATEGORY_COLOURS.map((colour) => {
              const active = selectedColour.toLowerCase() === colour.toLowerCase();
              return (
                <button
                  key={colour}
                  type="button"
                  aria-label={`Select colour ${colour}`}
                  aria-pressed={active}
                  data-picker-tile="true"
                  onClick={() => setValue('colour', colour, { shouldValidate: true })}
                  className={`h-10 w-10 rounded-xl flex items-center justify-center border-2 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                    active
                      ? 'border-stone-900 dark:border-white scale-105'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: colour }}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-stone-700 dark:text-stone-200">
            Icon
          </span>
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
            {AVAILABLE_CATEGORY_ICONS.map((iconKey) => {
              const Icon = getCategoryIcon(iconKey);
              const active = selectedIcon === iconKey;
              return (
                <button
                  key={iconKey}
                  type="button"
                  aria-label={`Select ${iconKey} icon`}
                  aria-pressed={active}
                  data-picker-tile="true"
                  onClick={() => setValue('icon', iconKey, { shouldValidate: true })}
                  className={`min-h-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                    active
                      ? 'border-blue-700 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-300 dark:hover:bg-[#192233]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex gap-2.5">
          <Button type="button" variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" fullWidth disabled={isSubmitting}>
            {editingCategory ? 'Save changes' : 'Create category'}
          </Button>
        </div>
      </form>
    </SheetModal>
  );
}
