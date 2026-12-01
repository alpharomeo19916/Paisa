import { X } from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';

export function Toast() {
  const toast = useBudgetStore((s) => s.toast);
  const dismissToast = useBudgetStore((s) => s.dismissToast);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md"
    >
      <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900 px-4 py-3 text-sm text-white shadow-lg dark:border-stone-700 dark:bg-[#192233]">
        <span className="font-medium">{toast.message}</span>
        <div className="flex items-center gap-2 shrink-0">
          {toast.undoActionLabel && toast.onUndo ? (
            <button
              type="button"
              onClick={() => void toast.onUndo?.()}
              className="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-400 hover:bg-stone-800 dark:hover:bg-[#212D42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer"
            >
              {toast.undoActionLabel}
            </button>
          ) : null}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-400 hover:bg-stone-800 hover:text-white dark:hover:bg-[#212D42] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
