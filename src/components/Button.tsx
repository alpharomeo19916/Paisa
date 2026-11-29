import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900 shadow-[0_1px_2px_rgba(29,78,216,0.28)] dark:bg-blue-400 dark:text-slate-950 dark:hover:bg-blue-300 dark:shadow-none',
  secondary:
    'bg-white text-stone-800 border border-stone-200/90 hover:bg-stone-50 hover:border-stone-300 active:bg-stone-100 shadow-[0_1px_2px_rgba(28,25,23,0.03)] dark:bg-[#182032] dark:text-stone-100 dark:border-white/[0.1] dark:hover:bg-[#202B42]',
  ghost:
    'bg-transparent text-stone-600 hover:bg-stone-100/90 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-[#182032] dark:hover:text-stone-100',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 dark:bg-rose-500 dark:text-white dark:hover:bg-rose-400',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-xl',
  md: 'min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl',
  lg: 'min-h-[48px] px-5 py-2.5 text-sm font-semibold rounded-xl',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth = false, className = '', type = 'button', children, ...rest }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-[#090D16] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full flex-1' : 'shrink-0'} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
