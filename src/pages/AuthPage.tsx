import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useBudgetStore } from '../store/useBudgetStore';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import { GuillocheWavePattern, RupeeMintSeal } from '../components/MoneyVisuals';

type AuthTab = 'login' | 'signup';

export function AuthPage() {
  const navigate = useNavigate();
  const user = useBudgetStore((s) => s.user);
  const authLoading = useBudgetStore((s) => s.authLoading);
  const authError = useBudgetStore((s) => s.authError);
  const clearAuthError = useBudgetStore((s) => s.clearAuthError);
  const signInWithGoogle = useBudgetStore((s) => s.signInWithGoogle);
  const enterGuestMode = useBudgetStore((s) => s.enterGuestMode);
  const theme = useBudgetStore((s) => s.settings.theme);
  const setTheme = useBudgetStore((s) => s.setTheme);

  const [tab, setTab] = useState<AuthTab>('login');
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleTabChange = (nextTab: AuthTab) => {
    setTab(nextTab);
    clearAuthError();
  };

  const handleGoogleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await signInWithGoogle(tab === 'signup' ? displayName : undefined);
    if (ok) {
      navigate('/', { replace: true });
    }
  };

  const handleGuestContinue = () => {
    enterGuestMode();
    navigate('/', { replace: true });
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden text-stone-900 dark:text-stone-100">
      {/* Ambient Treasury Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="auth-orb-slow absolute -top-28 -left-24 h-96 w-96 rounded-full bg-blue-500/[0.09] blur-3xl dark:bg-blue-500/[0.14]" />
        <div className="auth-orb-reverse absolute top-1/4 -right-28 h-[28rem] w-[28rem] rounded-full bg-violet-500/[0.09] blur-3xl dark:bg-violet-500/[0.14]" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-amber-400/[0.07] blur-3xl dark:bg-amber-400/[0.06]" />
        <div className="absolute inset-x-0 bottom-0 h-72 opacity-40 text-blue-600/30 dark:opacity-25 dark:text-blue-400/20">
          <GuillocheWavePattern />
        </div>
      </div>

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="group flex items-center gap-2.5 select-none">
          <RupeeMintSeal
            size="md"
            className="transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105"
          />
          <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
            e-wallet
          </span>
        </div>

        <button
          type="button"
          onClick={() => void setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-200/90 bg-white/90 text-stone-700 shadow-xs backdrop-blur-sm hover:bg-stone-50 dark:border-white/[0.1] dark:bg-[#111724]/90 dark:text-stone-200 dark:hover:bg-[#182032] cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5 text-amber-300 transition-transform duration-300 hover:rotate-45" />
          ) : (
            <Moon className="h-5 w-5 transition-transform duration-300 hover:-rotate-12" />
          )}
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Calm Editorial Finance Overview */}
          <div className="md:col-span-6 space-y-6">
            <div className="space-y-3.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600/10 ring-1 ring-blue-600/15 dark:bg-blue-400/10 dark:ring-blue-400/20">
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>Personal Wealth Ledger · ₹ INR</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-stone-900 dark:text-stone-100 leading-[1.12] text-balance">
                Know what you spent, what is left, and where it went.
              </h1>
              <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed max-w-lg">
                Welcome to e-wallet. Sign in or create your profile so every account, daily expense,
                monthly budget, and recurring bill stays organized in one calm place.
              </p>
            </div>

            <div className="ledger-rule" aria-hidden="true" />

            <ul className="space-y-3.5 text-sm text-stone-700 dark:text-stone-300">
              <li className="group flex items-start gap-3 transition-transform duration-200 hover:translate-x-1">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-blue-600/15 transition-colors group-hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-400/20 dark:group-hover:bg-blue-500/20">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Every account, entry, budget, and rule stays saved in your Profile Menu</span>
              </li>
              <li className="group flex items-start gap-3 transition-transform duration-200 hover:translate-x-1">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-blue-600/15 transition-colors group-hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-400/20 dark:group-hover:bg-blue-500/20">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Live daily safe-to-spend allowance with Indian rupee grouping (₹1,23,456.50)</span>
              </li>
              <li className="group flex items-start gap-3 transition-transform duration-200 hover:translate-x-1">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-blue-700 ring-1 ring-indigo-600/15 transition-colors group-hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-blue-400 dark:ring-indigo-400/20 dark:group-hover:bg-indigo-500/20">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Private to your verified account, with offline local mode & JSON backup</span>
              </li>
            </ul>
          </div>

          {/* Auth Passbook Card */}
          <div className="relative md:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-[28px] bg-gradient-to-br from-blue-500/15 via-violet-500/10 to-amber-400/15 opacity-75 blur-2xl dark:from-blue-500/20 dark:via-violet-500/15 dark:to-amber-400/10"
            />
            <Card
              variant="banknote"
              filigree
              padding="lg"
              className="relative overflow-hidden shadow-md backdrop-blur-md"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent dark:via-indigo-300/45"
              />

              {/* Log in / Sign up Switcher */}
              <div
                role="tablist"
                aria-label="Account access"
                className="relative grid grid-cols-2 rounded-xl bg-stone-100/90 p-1 ring-1 ring-inset ring-stone-200/70 dark:bg-[#182032]/90 dark:ring-white/[0.06]"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white shadow-sm ring-1 ring-stone-200/60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-[#111724] dark:ring-white/[0.08] ${
                    tab === 'signup' ? 'translate-x-full' : 'translate-x-0'
                  }`}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  onClick={() => handleTabChange('login')}
                  className={`relative z-10 min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                    tab === 'login'
                      ? 'text-stone-900 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signup'}
                  onClick={() => handleTabChange('signup')}
                  className={`relative z-10 min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                    tab === 'signup'
                      ? 'text-stone-900 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  Sign up
                </button>
              </div>

              <form onSubmit={(e) => void handleGoogleAuth(e)} className="mt-6 space-y-4">
                <div key={tab} className="auth-panel-swap">
                  <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {tab === 'login' ? 'Welcome back to e-wallet' : 'Create your e-wallet profile'}
                  </h2>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {tab === 'login'
                      ? 'Log in with Google to load your saved budgets and transactions.'
                      : 'Sign up with Google to save all your entered data in your profile.'}
                  </p>
                </div>

                {tab === 'signup' ? (
                  <div className="auth-panel-swap">
                    <Input
                      label="Display name (optional)"
                      type="text"
                      placeholder="e.g. Aarav Sharma"
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      hint="Shown in your Dashboard greeting & Profile Menu"
                    />
                  </div>
                ) : null}

                {authError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                ) : null}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={authLoading}
                  data-testid="google-auth-submit"
                  className="auth-btn-sheen relative overflow-hidden"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>
                    {authLoading
                      ? 'Connecting to Google...'
                      : tab === 'login'
                        ? 'Continue with Google'
                        : 'Sign up with Google'}
                  </span>
                </Button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-stone-200/90 dark:border-stone-800" />
                  <span className="mx-3 text-xs font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">
                    or
                  </span>
                  <div className="flex-grow border-t border-stone-200/90 dark:border-stone-800" />
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  fullWidth
                  onClick={handleGuestContinue}
                  data-testid="continue-local-btn"
                  className="group"
                >
                  <span>Continue without account (local only)</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
