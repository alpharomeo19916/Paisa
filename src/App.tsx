import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useBudgetStore } from './store/useBudgetStore';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toast } from './components/Toast';
import { TransactionModal } from './features/TransactionModal';
import { OnboardingFlow } from './features/OnboardingFlow';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedShell() {
  const user = useBudgetStore((s) => s.user);
  const guestMode = useBudgetStore((s) => s.guestMode);
  const onboardingCompleted = useBudgetStore((s) => s.settings.onboardingCompleted);

  if (!user && !guestMode) {
    return <Navigate to="/login" replace />;
  }

  if (!onboardingCompleted) {
    return (
      <>
        <OnboardingFlow />
        <Toast />
      </>
    );
  }

  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      <TransactionModal />
    </>
  );
}

function AppRoutes() {
  const initialized = useBudgetStore((s) => s.initialized);
  const authReady = useBudgetStore((s) => s.authReady);
  const user = useBudgetStore((s) => s.user);
  const fatalError = useBudgetStore((s) => s.fatalError);
  const init = useBudgetStore((s) => s.init);
  const currencySymbol = useBudgetStore((s) => s.settings.currencySymbol);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const symbol = (currencySymbol || '₹').trim().slice(0, 5) || '₹';
    document.documentElement.style.setProperty('--p-currency', JSON.stringify(symbol));
  }, [currencySymbol]);

  if (fatalError) {
    throw fatalError;
  }

  if (!initialized || !authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] dark:bg-[#0B0F17]">
        <div className="h-8 w-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin dark:border-blue-400" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <AuthPage />}
        />
        <Route element={<ProtectedShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  const handleRecover = async () => {
    const store = useBudgetStore.getState();
    store.clearFatalError();
    await store.signOutUser();
    if (window.location.pathname !== '/login') {
      window.history.replaceState(null, '', '/login');
    }
  };

  return (
    <ErrorBoundary onRecover={handleRecover}>
      <AppRoutes />
    </ErrorBoundary>
  );
}
