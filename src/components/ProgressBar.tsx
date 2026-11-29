import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { BudgetStatus } from '../types';

interface ProgressBarProps {
  percentage: number;
  status: BudgetStatus;
  label?: string;
}

const BAR_COLORS: Record<BudgetStatus, string> = {
  normal: 'bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-400 dark:to-blue-300',
  warning: 'bg-gradient-to-r from-amber-500 to-amber-600 dark:from-amber-400 dark:to-amber-300',
  over: 'bg-gradient-to-r from-rose-500 to-rose-600 dark:from-rose-500 dark:to-rose-400',
};

const STATUS_META: Record<
  BudgetStatus,
  { text: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  normal: {
    text: 'On track',
    textClass: 'text-blue-700 dark:text-blue-400',
    Icon: CheckCircle2,
  },
  warning: {
    text: 'Near limit',
    textClass: 'text-amber-700 dark:text-amber-400',
    Icon: AlertTriangle,
  },
  over: {
    text: 'Over budget',
    textClass: 'text-rose-600 dark:text-rose-400',
    Icon: AlertCircle,
  },
};

export function ProgressBar({ percentage, status, label }: ProgressBarProps) {
  const clampedWidth = Math.max(0, Math.min(100, percentage));
  const meta = STATUS_META[status];
  const StatusIcon = meta.Icon;

  return (
    <div className="space-y-1.5">
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-stone-100 ring-1 ring-inset ring-stone-200/70 dark:bg-[#182032] dark:ring-white/[0.06]"
        role="progressbar"
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Budget progress'}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[status]}`}
          style={{ width: `${clampedWidth}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={`inline-flex items-center gap-1 font-medium ${meta.textClass}`}>
          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{meta.text}</span>
        </span>
        <span className="font-ledger tabular-nums font-medium text-stone-600 dark:text-stone-300">
          {Math.round(percentage)}%
        </span>
      </div>
    </div>
  );
}
