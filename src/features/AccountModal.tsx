import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SheetModal } from '../components/SheetModal';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { useBudgetStore } from '../store/useBudgetStore';
import { accountFormSchema, AccountFormValues } from '../logic/validation';
import { Account } from '../types';
import { paiseToRupeeInput, parseRupeesToPaise } from '../utils/money';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAccount: Account | null;
}

export function AccountModal({ isOpen, onClose, editingAccount }: AccountModalProps) {
  const saveAccount = useBudgetStore((s) => s.saveAccount);
  const showToast = useBudgetStore((s) => s.showToast);
  const currencySymbol = useBudgetStore((s) => s.settings.currencySymbol);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema) as never,
    defaultValues: {
      name: '',
      type: 'bank',
      openingBalanceText: '0',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingAccount) {
      reset({
        name: editingAccount.name,
        type: editingAccount.type,
        openingBalanceText: paiseToRupeeInput(editingAccount.openingBalance),
      });
    } else {
      reset({
        name: '',
        type: 'bank',
        openingBalanceText: '0',
      });
    }
  }, [isOpen, editingAccount, reset]);

  const onSubmit = async (values: AccountFormValues) => {
    const text = values.openingBalanceText === '' ? '0' : values.openingBalanceText;
    const openingBalance = parseRupeesToPaise(text);
    if (openingBalance === null) return;

    await saveAccount(
      {
        name: values.name.trim(),
        type: values.type,
        openingBalance,
      },
      editingAccount?.id
    );
    showToast({
      message: editingAccount ? 'Account updated' : 'Account added',
      tone: 'success',
    });
    onClose();
  };

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={editingAccount ? 'Edit account' : 'Add account'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Account name"
          placeholder="e.g. HDFC Savings, Paytm UPI"
          error={errors.name?.message}
          {...register('name')}
        />

        <Select label="Account type" error={errors.type?.message} {...register('type')}>
          <option value="bank">Bank Account</option>
          <option value="upi">UPI Wallet</option>
          <option value="cash">Cash</option>
          <option value="credit_card">Credit Card</option>
        </Select>

        <Input
          label="Opening balance"
          inputMode="decimal"
          hint="Use negative for credit card dues"
          prefixNode={<span>{currencySymbol}</span>}
          error={errors.openingBalanceText?.message}
          {...register('openingBalanceText')}
        />

        <div className="pt-2 flex gap-2.5">
          <Button type="button" variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" fullWidth disabled={isSubmitting}>
            {editingAccount ? 'Save changes' : 'Add account'}
          </Button>
        </div>
      </form>
    </SheetModal>
  );
}
