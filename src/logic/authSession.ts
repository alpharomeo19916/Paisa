import { createDefaultAccounts, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../db/defaults';
import { Account, AppSettings, Budget, Category, RecurringRule, ThemeMode, Transaction } from '../types';

export interface FirestoreErrorGuardInput {
  isSubscribed: boolean;
  hasAuthUser: boolean;
  isSigningOut: boolean;
  error?: unknown;
}

/**
 * Determines whether a Firestore callback or sync error should be ignored
 * because the user is signing out or has already signed out / unsubscribed.
 */
export function shouldIgnoreFirestoreError(input: FirestoreErrorGuardInput): boolean {
  if (!input.isSubscribed || input.isSigningOut || !input.hasAuthUser) {
    return true;
  }
  return false;
}

export interface SignedOutCacheState {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  settings: AppSettings;
}

export function buildSignedOutCacheState(theme: ThemeMode): SignedOutCacheState {
  const accounts = createDefaultAccounts();
  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    theme,
    onboardingCompleted: false,
    lastUsedAccountId: accounts[0]?.id,
  };
  return {
    accounts,
    categories: [...DEFAULT_CATEGORIES],
    transactions: [],
    budgets: [],
    recurringRules: [],
    settings,
  };
}
