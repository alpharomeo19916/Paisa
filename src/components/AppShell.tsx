import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ListOrdered,
  PiggyBank,
  PieChart,
  Settings,
  Plus,
  Sun,
  Moon,
} from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { Toast } from './Toast';
import { ProfileMenu } from './ProfileMenu';
import { RupeeMintSeal } from './MoneyVisuals';

interface AppShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', Icon: ListOrdered },
  { to: '/budgets', label: 'Budgets', Icon: PiggyBank },
  { to: '/reports', label: 'Reports', Icon: PieChart },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

export function AppShell({ children }: AppShellProps) {
  const openAddTransaction = useBudgetStore((s) => s.openAddTransaction);
  const theme = useBudgetStore((s) => s.settings.theme);
  const setTheme = useBudgetStore((s) => s.setTheme);

  const toggleTheme = () => {
    void setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row text-stone-900 dark:text-stone-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:sticky md:top-0 md:h-screen border-r border-stone-200/80 bg-[#FDFBF7]/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0E1320]/95">
        <div className="flex items-center justify-between px-5 h-16 border-b border-stone-200/70 dark:border-white/[0.07]">
          <NavLink
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 rounded-xl"
          >
            <RupeeMintSeal size="sm" />
            <span className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              BudgetBeacon
            </span>
          </NavLink>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#182032] dark:hover:text-stone-100 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400"
          >
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-blue-400" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_2px_6px_-1px_rgba(29,78,216,0.35)] hover:bg-blue-800 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-blue-400 dark:text-slate-950 dark:shadow-none dark:hover:bg-blue-300 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-[#0E1320] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add entry</span>
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-blue-700/[0.08] text-blue-800 font-semibold ring-1 ring-inset ring-blue-700/15 dark:bg-blue-400/[0.12] dark:text-blue-300 dark:ring-blue-400/20'
                    : 'font-medium text-stone-600 hover:bg-stone-100/80 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#182032] dark:hover:text-stone-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-blue-700 dark:text-blue-400' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Left-corner Profile Menu inside sidebar footer */}
        <div className="px-3 pt-2 pb-3">
          <div className="ledger-rule mb-2.5" aria-hidden="true" />
          <ProfileMenu variant="sidebar" />
        </div>
      </aside>

      {/* Mobile Top App Bar (compact 52px to keep total sticky height <= 15% of viewport) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between h-[52px] px-4 border-b border-stone-200/80 bg-[#FDFBF7]/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0E1320]/95">
        <NavLink
          to="/"
          className="flex items-center gap-2 whitespace-nowrap"
        >
          <RupeeMintSeal size="sm" />
          <span className="font-display text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100">
            BudgetBeacon
          </span>
        </NavLink>
        <div className="flex items-center gap-1 -mr-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-[#182032] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400"
          >
            {theme === 'dark' ? <Moon className="h-5 w-5 text-blue-400" /> : <Sun className="h-5 w-5 text-amber-500" />}
          </button>
          <ProfileMenu variant="mobile-header" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-32 md:pb-24">
          {children}
        </div>
      </main>

      {/* Floating + Action Button reachable from every main screen */}
      <button
        type="button"
        onClick={() => openAddTransaction('expense')}
        aria-label="Add transaction"
        data-testid="fab-add-transaction"
        className="fixed bottom-20 right-4 md:bottom-7 md:right-7 z-40 h-14 w-14 flex items-center justify-center rounded-full bg-blue-700 text-white shadow-[0_8px_22px_-4px_rgba(29,78,216,0.45)] hover:bg-blue-800 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-blue-400 dark:text-slate-950 dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.6)] dark:hover:bg-blue-300 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-[#090D16] cursor-pointer"
      >
        <Plus className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200/85 bg-[#FDFBF7]/95 backdrop-blur-md pb-safe dark:border-white/[0.08] dark:bg-[#0E1320]/95"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 text-[10px] tracking-tight font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-400 font-semibold'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-0.5 w-7 rounded-full bg-blue-700 dark:bg-blue-400"
                    />
                  ) : null}
                  <Icon
                    className={`h-5 w-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-full px-0.5">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <Toast />
    </div>
  );
}
