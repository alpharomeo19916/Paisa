import { Category } from '../types';
import { getCategoryIcon } from '../utils/icons';

interface CategoryChipProps {
  category?: Category;
  fallbackLabel?: string;
  iconKey?: string;
  colour?: string;
  size?: 'sm' | 'md';
  onClick?: () => void;
  selected?: boolean;
}

export function CategoryChip({
  category,
  fallbackLabel = 'Other',
  iconKey,
  colour,
  size = 'md',
  onClick,
  selected = false,
}: CategoryChipProps) {
  const label = category?.name ?? fallbackLabel;
  const resolvedColour = category?.colour ?? colour ?? '#2563EB';
  const Icon = getCategoryIcon(category?.icon ?? iconKey);

  const iconBoxSize = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        data-category-chip="true"
        className={`min-h-[44px] flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
          selected
            ? 'border-blue-700 bg-blue-50/80 text-blue-950 dark:border-blue-400 dark:bg-blue-950/60 dark:text-blue-100'
            : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-[#121824] dark:text-stone-200 dark:hover:bg-[#192233]'
        }`}
      >
        <span
          className={`flex shrink-0 items-center justify-center ${iconBoxSize}`}
          style={{ backgroundColor: `${resolvedColour}1A`, color: resolvedColour }}
          aria-hidden="true"
        >
          <Icon className={iconSize} />
        </span>
        <span className="truncate text-[13px] font-medium">{label}</span>
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      <span
        className={`flex shrink-0 items-center justify-center ${iconBoxSize}`}
        style={{ backgroundColor: `${resolvedColour}1A`, color: resolvedColour }}
        aria-hidden="true"
      >
        <Icon className={iconSize} />
      </span>
      <span className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
        {label}
      </span>
    </div>
  );
}
