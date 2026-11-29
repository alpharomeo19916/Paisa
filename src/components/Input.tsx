import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  prefixNode?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, prefixNode, id, className = '', ...rest }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-stone-700 dark:text-stone-200"
          >
            {label}
          </label>
          {error ? (
            <span role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 text-right">
              {error}
            </span>
          ) : hint ? (
            <span className="text-xs text-stone-500 dark:text-stone-400 text-right">{hint}</span>
          ) : null}
        </div>
        <div className="relative flex items-center">
          {prefixNode ? (
            <div className="pointer-events-none absolute left-3.5 flex items-center text-stone-500 dark:text-stone-400">
              {prefixNode}
            </div>
          ) : null}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={`w-full min-h-[44px] rounded-xl border bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:bg-[#121824] dark:text-stone-100 dark:placeholder:text-stone-500 ${
              error
                ? 'border-rose-500 focus-visible:ring-rose-500 dark:border-rose-500'
                : 'border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600'
            } ${prefixNode ? 'pl-9' : ''} ${className}`}
            {...rest}
          />
        </div>
      </div>
    );
  }
);

Input.displayName = 'Input';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, id, className = '', children, ...rest }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-stone-700 dark:text-stone-200"
          >
            {label}
          </label>
          {error ? (
            <span role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 text-right">
              {error}
            </span>
          ) : null}
        </div>
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error)}
          className={`w-full min-h-[44px] rounded-xl border bg-white px-3.5 py-2 text-sm text-stone-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:bg-[#121824] dark:text-stone-100 ${
            error
              ? 'border-rose-500 focus-visible:ring-rose-500 dark:border-rose-500'
              : 'border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600'
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
      </div>
    );
  }
);

Select.displayName = 'Select';
