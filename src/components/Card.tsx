import React from 'react';
import { BanknoteCornerFiligree } from './MoneyVisuals';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'banknote' | 'mint';
  filigree?: boolean;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

const VARIANT_MAP = {
  default:
    'border border-stone-200/85 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.03)] dark:border-white/[0.08] dark:bg-[#111724]',
  banknote:
    'border border-stone-200/90 bg-white banknote-border dark:border-white/[0.09] dark:bg-[#111724]',
  mint:
    'border border-blue-900/90 bg-gradient-to-br from-[#0F2357] via-[#0B193E] to-[#060D21] text-white mint-gold-border dark:border-blue-500/25 dark:from-[#102459] dark:via-[#0A1636] dark:to-[#050A18]',
};

export function Card({
  padding = 'md',
  variant = 'default',
  filigree = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`relative rounded-2xl ${VARIANT_MAP[variant]} ${PADDING_MAP[padding]} ${className}`}
      {...rest}
    >
      {filigree ? (
        <BanknoteCornerFiligree tone={variant === 'mint' ? 'gold' : 'teal'} />
      ) : null}
      {children}
    </div>
  );
}
