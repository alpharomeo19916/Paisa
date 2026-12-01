import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonthsToPeriod, formatPeriodLabel, getPeriodForDate, getTodayLocal } from '../utils/date';
import { useBudgetStore } from '../store/useBudgetStore';

export function MonthSwitcher() {
  const selectedPeriod = useBudgetStore((s) => s.selectedPeriod);
  const setSelectedPeriod = useBudgetStore((s) => s.setSelectedPeriod);
  const monthStartDay = useBudgetStore((s) => s.settings.monthStartDay);

  const currentPeriod = getPeriodForDate(getTodayLocal(), monthStartDay);
  const isCurrent = selectedPeriod === currentPeriod;

  return (
    <div
      data-month-switcher="true"
      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-[#121824]"
    >
      <button
        type="button"
        onClick={() => setSelectedPeriod(addMonthsToPeriod(selectedPeriod, -1))}
        aria-label="Previous month"
        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:text-stone-300 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => setSelectedPeriod(currentPeriod)}
        title={isCurrent ? 'Current period' : 'Jump to current period'}
        className="min-h-[38px] px-2.5 text-sm font-semibold text-stone-800 hover:text-blue-700 dark:text-stone-100 dark:hover:text-blue-400 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 rounded-lg cursor-pointer"
      >
        {formatPeriodLabel(selectedPeriod, monthStartDay)}
      </button>

      <button
        type="button"
        onClick={() => setSelectedPeriod(addMonthsToPeriod(selectedPeriod, 1))}
        aria-label="Next month"
        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 dark:text-stone-300 dark:hover:bg-[#192233] dark:hover:text-stone-100 cursor-pointer"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
