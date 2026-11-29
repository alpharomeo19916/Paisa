import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { TransactionType } from '../types';
import { formatPaise } from '../utils/money';

interface TransactionAmountProps {
  type: TransactionType;
  amount: number;
  currencySymbol?: string;
  showIcon?: boolean;
  className?: string;
}

export function TransactionAmount({
  type,
  amount,
  currencySymbol = '₹',
  showIcon = true,
  className = '',
}: TransactionAmountProps) {
  if (type === 'income') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-ledger tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 ${className}`}
      >
        {showIcon ? <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
        <span>+{formatPaise(amount, { currencySymbol, showSign: 'never' })}</span>
      </span>
    );
  }

  if (type === 'expense') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-ledger tabular-nums font-semibold text-rose-600 dark:text-rose-400 ${className}`}
      >
        {showIcon ? <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
        <span>-{formatPaise(amount, { currencySymbol, showSign: 'never' })}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-ledger tabular-nums font-semibold text-stone-700 dark:text-stone-300 ${className}`}
    >
      {showIcon ? <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
      <span>{formatPaise(amount, { currencySymbol, showSign: 'never' })}</span>
    </span>
  );
}
