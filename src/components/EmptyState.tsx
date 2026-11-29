import React from 'react';
import { Button } from './Button';
import { BanknoteCornerFiligree, CoinStackIllustration } from './MoneyVisuals';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <div className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-700/25 bg-white/90 px-6 py-10 text-center banknote-border dark:border-blue-400/25 dark:bg-[#121824]/80">
      <BanknoteCornerFiligree tone="teal" />
      <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50/90 text-blue-700 dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-300">
        {icon ?? <CoinStackIllustration />}
      </div>
      <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-stone-500 dark:text-stone-400">{description}</p>
      {(actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction) ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction ? (
            <Button onClick={onAction}>{actionLabel}</Button>
          ) : null}
          {secondaryActionLabel && onSecondaryAction ? (
            <Button variant="secondary" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
