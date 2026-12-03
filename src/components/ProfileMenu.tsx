import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronsUpDown,
  Cloud,
  HardDrive,
  LogIn,
  LogOut,
  Moon,
  Settings,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';

interface ProfileMenuProps {
  variant: 'sidebar' | 'mobile-header';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileMenu({ variant }: ProfileMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isOnProfile = location.pathname === '/profile';
  const user = useBudgetStore((s) => s.user);
  const syncStatus = useBudgetStore((s) => s.syncStatus);
  const accounts = useBudgetStore((s) => s.accounts);
  const transactions = useBudgetStore((s) => s.transactions);
  const budgets = useBudgetStore((s) => s.budgets);
  const recurringRules = useBudgetStore((s) => s.recurringRules);
  const theme = useBudgetStore((s) => s.settings.theme);
  const setTheme = useBudgetStore((s) => s.setTheme);
  const signOutUser = useBudgetStore((s) => s.signOutUser);

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const displayName = user?.displayName || 'Local Profile';
  const subtitle = user?.email || 'Saved on this device';
  const initials = getInitials(displayName);

  const activeAccountsCount = accounts.filter((a) => !a.archived).length;
  const txCount = transactions.length;
  const budgetsCount = budgets.length;
  const rulesCount = recurringRules.length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const goTo = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setOpen(false);
    try {
      await signOutUser();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const avatar = user?.photoURL ? (
    <img
      src={user.photoURL}
      alt={displayName}
      referrerPolicy="no-referrer"
      className="h-8 w-8 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
    />
  ) : (
    <span className="h-8 w-8 rounded-full bg-blue-700 text-white dark:bg-blue-400 dark:text-slate-950 text-xs font-bold flex items-center justify-center shrink-0">
      {initials}
    </span>
  );

  return (
    <div ref={containerRef} className="relative">
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Open profile menu"
          data-testid="sidebar-profile-menu-btn"
          className={`w-full min-h-[52px] flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 cursor-pointer ${
            isOnProfile
              ? 'bg-blue-50 dark:bg-blue-950/60'
              : 'hover:bg-stone-100 dark:hover:bg-[#192233]'
          }`}
        >
          {avatar}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
              {displayName}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
              {subtitle}
            </p>
          </div>
          <ChevronsUpDown
            className="h-4 w-4 text-stone-400 dark:text-stone-500 shrink-0"
            aria-hidden="true"
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Open profile menu"
          data-testid="mobile-profile-menu-btn"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-[#192233] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 cursor-pointer"
        >
          {avatar}
        </button>
      )}

      {open ? (
        <div
          role="menu"
          aria-label="Profile menu"
          data-testid="profile-menu-popover"
          className={`z-50 w-72 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl dark:border-stone-700 dark:bg-[#121824] ${
            variant === 'sidebar'
              ? 'absolute bottom-full left-0 mb-2'
              : 'absolute top-full right-0 mt-1.5'
          }`}
        >
          {/* User Header */}
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-stone-100 dark:border-stone-800">
            {avatar}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                {displayName}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate">{subtitle}</p>
            </div>
          </div>

          {/* Persistence status */}
          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 px-1">
            {user ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>
                  {syncStatus === 'syncing'
                    ? 'Saving to cloud profile...'
                    : 'All data saved to cloud profile'}
                </span>
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span>Saved in local profile</span>
              </>
            )}
          </div>

          {/* Saved Data Quick Counts */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => goTo('/profile?section=accounts')}
              className="rounded-xl bg-stone-50 px-2.5 py-2 text-left hover:bg-stone-100 dark:bg-[#192233] dark:hover:bg-[#212D42] cursor-pointer transition-colors"
            >
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Accounts</p>
              <p className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {activeAccountsCount}
              </p>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => goTo('/profile?section=transactions')}
              className="rounded-xl bg-stone-50 px-2.5 py-2 text-left hover:bg-stone-100 dark:bg-[#192233] dark:hover:bg-[#212D42] cursor-pointer transition-colors"
            >
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Entries</p>
              <p className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {txCount}
              </p>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => goTo('/profile?section=budgets')}
              className="rounded-xl bg-stone-50 px-2.5 py-2 text-left hover:bg-stone-100 dark:bg-[#192233] dark:hover:bg-[#212D42] cursor-pointer transition-colors"
            >
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Budgets</p>
              <p className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {budgetsCount}
              </p>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => goTo('/profile?section=recurring')}
              className="rounded-xl bg-stone-50 px-2.5 py-2 text-left hover:bg-stone-100 dark:bg-[#192233] dark:hover:bg-[#212D42] cursor-pointer transition-colors"
            >
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Recurring</p>
              <p className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                {rulesCount}
              </p>
            </button>
          </div>

          {/* Menu Actions */}
          <div className="mt-2.5 pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => goTo('/profile')}
              className="w-full min-h-[42px] flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-[#192233] cursor-pointer"
            >
              <UserIcon className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Profile & Saved Data</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => goTo('/settings')}
              className="w-full min-h-[42px] flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-[#192233] cursor-pointer"
            >
              <Settings className="h-4 w-4 text-stone-500 dark:text-stone-400" aria-hidden="true" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => void setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-full min-h-[42px] flex items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-[#192233] cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {theme === 'dark' ? (
                  <Moon className="h-4 w-4 text-blue-400" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                )}
                <span>{theme === 'dark' ? 'Dark theme' : 'Light theme'}</span>
              </span>
              <span className="text-xs text-stone-400">Switch</span>
            </button>

            {user ? (
              <button
                type="button"
                role="menuitem"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                data-testid="profile-menu-logout-btn"
                className="w-full min-h-[42px] flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => goTo('/login')}
                className="w-full min-h-[42px] flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40 cursor-pointer"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Log in / Sign up</span>
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
