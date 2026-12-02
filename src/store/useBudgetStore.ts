import { create } from 'zustand';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  updateProfile,
  type Unsubscribe,
} from 'firebase/auth';
import {
  Account,
  AppSettings,
  BackupPayload,
  Budget,
  Category,
  RecurringRule,
  ThemeMode,
  Transaction,
  TransactionType,
  UserProfile,
} from '../types';
import { db } from '../db/database';
import { createDefaultAccounts, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../db/defaults';
import { buildSampleDataset } from '../db/sampleData';
import {
  ensureUserProfileDoc,
  loadAllCloudCollections,
  replaceAllCloudCollections,
  subscribeCloudCollections,
  syncBatchEntities,
  syncDeleteAccount,
  syncDeleteBudget,
  syncDeleteCategory,
  syncDeleteRecurringRule,
  syncDeleteTransaction,
  syncSaveAccount,
  syncSaveBudget,
  syncSaveCategory,
  syncSaveRecurringRule,
  syncSaveTransaction,
  updateUserProfileFields,
} from '../db/firestoreSync';
import { parseUserSettingsFromProfile } from '../db/firestoreMappers';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import { buildSignedOutCacheState, shouldIgnoreFirestoreError } from '../logic/authSession';
import {
  buildOnboardedAccounts,
  preserveCreatedAtForAccounts,
  preserveCreatedAtForTransactions,
} from '../logic/cloudSyncHelpers';
import { generateMissedOccurrences } from '../logic/recurring';
import { getPeriodForDate, getTodayLocal } from '../utils/date';

const GUEST_MODE_KEY = 'budget_manager_guest_mode';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
  undoActionLabel?: string;
  onUndo?: () => Promise<void> | void;
}

export interface TransactionModalState {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  defaultType: TransactionType;
}

interface BudgetStore {
  initialized: boolean;
  authReady: boolean;
  user: UserProfile | null;
  guestMode: boolean;
  authLoading: boolean;
  authError: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedAt: string | null;
  fatalError: Error | null;

  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  settings: AppSettings;
  selectedPeriod: string;
  toast: ToastMessage | null;
  transactionModal: TransactionModalState;

  init: () => Promise<void>;
  signInWithGoogle: (preferredDisplayName?: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  enterGuestMode: () => void;
  clearAuthError: () => void;
  clearFatalError: () => void;
  updateProfileDisplayName: (displayName: string) => Promise<void>;

  setSelectedPeriod: (periodMonth: string) => void;
  showToast: (toast: Omit<ToastMessage, 'id'>, durationMs?: number) => void;
  dismissToast: () => void;

  openAddTransaction: (defaultType?: TransactionType) => void;
  openEditTransaction: (tx: Transaction) => void;
  closeTransactionModal: () => void;

  saveTransaction: (
    input: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  saveAccount: (account: Omit<Account, 'id' | 'createdAt'>, existingId?: string) => Promise<Account>;
  archiveAccount: (id: string) => Promise<void>;
  unarchiveAccount: (id: string) => Promise<void>;
  reassignAndDeleteAccount: (fromAccountId: string, toAccountId: string) => Promise<void>;
  deleteUnusedAccount: (id: string) => Promise<void>;

  saveCategory: (category: Omit<Category, 'id'>, existingId?: string) => Promise<Category>;
  archiveCategory: (id: string) => Promise<void>;
  unarchiveCategory: (id: string) => Promise<void>;
  reassignAndDeleteCategory: (fromCategoryId: string, toCategoryId: string) => Promise<void>;
  deleteUnusedCategory: (id: string) => Promise<void>;

  upsertBudget: (categoryId: string, month: string, limit: number) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  copyLastMonthBudgets: (targetMonth: string) => Promise<number>;

  saveRecurringRule: (rule: Omit<RecurringRule, 'id'>, existingId?: string) => Promise<void>;
  toggleRecurringRule: (id: string) => Promise<void>;
  deleteRecurringRule: (id: string) => Promise<void>;

  updateSettings: (patch: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  completeOnboarding: (opts?: {
    currency?: string;
    currencySymbol?: string;
    accounts?: Array<{ name: string; type: Account['type']; openingBalance: number }>;
    budgets?: Array<{ categoryId: string; limit: number }>;
  }) => Promise<void>;

  loadSampleData: () => Promise<void>;
  removeSampleData: () => Promise<void>;
  exportBackup: () => BackupPayload;
  restoreBackup: (payload: BackupPayload) => Promise<void>;
  resetAllData: () => Promise<void>;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
let initPromise: Promise<void> | null = null;
let authUnsubscribe: Unsubscribe | null = null;
let cloudUnsubscribe: Unsubscribe | null = null;
let pendingPreferredDisplayName: string | undefined;
let authEventSeq = 0;
let isSigningOut = false;

function detachCloudListeners() {
  if (cloudUnsubscribe) {
    try {
      cloudUnsubscribe();
    } catch {
      // Ignore cleanup errors
    }
    cloudUnsubscribe = null;
  }
}

function applyThemeClass(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function applyCurrencySymbol(currencySymbol: string) {
  if (typeof document === 'undefined') return;
  const symbol = (currencySymbol || '₹').trim().slice(0, 5) || '₹';
  document.documentElement.style.setProperty('--p-currency', JSON.stringify(symbol));
}

function readGuestModeFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const autostart = new URLSearchParams(window.location.search).get('autostart') === '1';
  if (autostart) return true;
  try {
    return window.localStorage.getItem(GUEST_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeGuestModeFlag(enabled: boolean) {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(GUEST_MODE_KEY, '1');
    } else {
      window.localStorage.removeItem(GUEST_MODE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

async function replaceLocalDexieCache(data: {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  settings: AppSettings;
}): Promise<void> {
  await db.transaction(
    'rw',
    [db.accounts, db.categories, db.transactions, db.budgets, db.recurringRules, db.settings],
    async () => {
      await db.accounts.clear();
      if (data.accounts.length > 0) await db.accounts.bulkPut(data.accounts);
      await db.categories.clear();
      if (data.categories.length > 0) await db.categories.bulkPut(data.categories);
      await db.transactions.clear();
      if (data.transactions.length > 0) await db.transactions.bulkPut(data.transactions);
      await db.budgets.clear();
      if (data.budgets.length > 0) await db.budgets.bulkPut(data.budgets);
      await db.recurringRules.clear();
      if (data.recurringRules.length > 0) await db.recurringRules.bulkPut(data.recurringRules);
      await db.settings.put(data.settings);
    }
  );
}

async function loadLocalStateFromDexie() {
  let [accounts, categories, transactions, budgets, recurringRules, settingsRow] =
    await Promise.all([
      db.accounts.toArray(),
      db.categories.toArray(),
      db.transactions.toArray(),
      db.budgets.toArray(),
      db.recurringRules.toArray(),
      db.settings.get('app'),
    ]);

  if (categories.length === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
    categories = [...DEFAULT_CATEGORIES];
  }

  if (accounts.length === 0) {
    const defaults = createDefaultAccounts();
    await db.accounts.bulkPut(defaults);
    accounts = defaults;
  }

  let settings = settingsRow ?? { ...DEFAULT_SETTINGS };
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  if (!settingsRow) {
    if (autostart) {
      settings = { ...settings, onboardingCompleted: true };
    }
    await db.settings.put(settings);
  } else if (autostart && !settings.onboardingCompleted) {
    settings = { ...settings, onboardingCompleted: true };
    await db.settings.put(settings);
  }

  const todayYmd = getTodayLocal();
  const { newTransactions, updatedRules } = generateMissedOccurrences(
    recurringRules,
    transactions,
    todayYmd
  );

  if (newTransactions.length > 0 || updatedRules.length > 0) {
    await db.transaction('rw', db.transactions, db.recurringRules, async () => {
      if (newTransactions.length > 0) {
        await db.transactions.bulkAdd(newTransactions);
      }
      if (updatedRules.length > 0) {
        await db.recurringRules.bulkPut(updatedRules);
      }
    });
    transactions = [...transactions, ...newTransactions];
    const updatedMap = new Map(updatedRules.map((r) => [r.id, r]));
    recurringRules = recurringRules.map((r) => updatedMap.get(r.id) ?? r);
  }

  return { accounts, categories, transactions, budgets, recurringRules, settings };
}

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in pop-up was closed before completing.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Allow pop-ups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was replaced. Please try again.';
    case 'auth/network-request-failed':
      return 'Network error while signing in. Check your connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for sign-in in Firebase Auth.';
    default:
      return error instanceof Error ? error.message : 'Unable to sign in right now.';
  }
}

export const useBudgetStore = create<BudgetStore>((set, get) => {
  async function runCloudSync(fn: () => Promise<void>): Promise<void> {
    if (isSigningOut || !get().user || !auth.currentUser) return;
    set({ syncStatus: 'syncing' });
    try {
      await fn();
      if (!isSigningOut && get().user && auth.currentUser) {
        set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      }
    } catch (err) {
      if (
        shouldIgnoreFirestoreError({
          isSubscribed: true,
          hasAuthUser: Boolean(auth.currentUser) && Boolean(get().user),
          isSigningOut,
          error: err,
        })
      ) {
        set({ syncStatus: 'idle' });
        return;
      }
      set({
        syncStatus: 'error',
        fatalError: err instanceof Error ? err : new Error(String(err)),
      });
      throw err;
    }
  }

  return {
    initialized: false,
    authReady: false,
    user: null,
    guestMode: readGuestModeFlag(),
    authLoading: false,
    authError: null,
    syncStatus: 'idle',
    lastSyncedAt: null,
    fatalError: null,

    accounts: [],
    categories: [],
    transactions: [],
    budgets: [],
    recurringRules: [],
    settings: DEFAULT_SETTINGS,
    selectedPeriod: getPeriodForDate(getTodayLocal(), 1),
    toast: null,
    transactionModal: {
      isOpen: false,
      editingTransaction: null,
      defaultType: 'expense',
    },

    init: async () => {
      if (get().initialized && get().authReady) return;
      if (initPromise) return initPromise;

      initPromise = (async () => {
        void testConnection();

        const local = await loadLocalStateFromDexie();
        applyThemeClass(local.settings.theme);
        applyCurrencySymbol(local.settings.currencySymbol);
        const currentPeriod = getPeriodForDate(getTodayLocal(), local.settings.monthStartDay);

        set({
          initialized: true,
          guestMode: readGuestModeFlag(),
          accounts: local.accounts,
          categories: local.categories,
          transactions: local.transactions,
          budgets: local.budgets,
          recurringRules: local.recurringRules,
          settings: local.settings,
          selectedPeriod: currentPeriod,
        });

        await new Promise<void>((resolve) => {
          let firstAuthEventResolved = false;

          if (authUnsubscribe) authUnsubscribe();
          authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            const seq = ++authEventSeq;
            detachCloudListeners();

            if (!firebaseUser) {
              if (isSigningOut) {
                set({ authReady: true, user: null, syncStatus: 'idle' });
                if (!firstAuthEventResolved) {
                  firstAuthEventResolved = true;
                  resolve();
                }
                return;
              }
              try {
                const refreshedLocal = await loadLocalStateFromDexie();
                if (seq !== authEventSeq || isSigningOut) {
                  if (!firstAuthEventResolved) {
                    firstAuthEventResolved = true;
                    resolve();
                  }
                  return;
                }
                applyThemeClass(refreshedLocal.settings.theme);
                applyCurrencySymbol(refreshedLocal.settings.currencySymbol);
                set({
                  authReady: true,
                  user: null,
                  guestMode: readGuestModeFlag(),
                  fatalError: null,
                  syncStatus: 'idle',
                  accounts: refreshedLocal.accounts,
                  categories: refreshedLocal.categories,
                  transactions: refreshedLocal.transactions,
                  budgets: refreshedLocal.budgets,
                  recurringRules: refreshedLocal.recurringRules,
                  settings: refreshedLocal.settings,
                  selectedPeriod: getPeriodForDate(
                    getTodayLocal(),
                    refreshedLocal.settings.monthStartDay
                  ),
                });
              } catch {
                if (seq === authEventSeq && !isSigningOut) {
                  set({
                    authReady: true,
                    user: null,
                    guestMode: readGuestModeFlag(),
                    fatalError: null,
                    syncStatus: 'idle',
                  });
                }
              }
              if (!firstAuthEventResolved) {
                firstAuthEventResolved = true;
                resolve();
              }
              return;
            }

            const preferredName = pendingPreferredDisplayName;
            pendingPreferredDisplayName = undefined;

            const baseProfile: UserProfile = {
              uid: firebaseUser.uid,
              displayName:
                firebaseUser.displayName?.trim() ||
                firebaseUser.email?.split('@')[0] ||
                'Budget User',
              email: firebaseUser.email ?? '',
              photoURL: firebaseUser.photoURL ?? undefined,
            };

            set({ syncStatus: 'syncing', authError: null, fatalError: null });

            try {
              const currentLocalState = get();
              const { profile, settings: cloudSettings, isNew } = await ensureUserProfileDoc(
                baseProfile,
                currentLocalState.settings,
                preferredName
              );
              if (seq !== authEventSeq || isSigningOut || !auth.currentUser) {
                if (!firstAuthEventResolved) {
                  firstAuthEventResolved = true;
                  resolve();
                }
                return;
              }

              let accounts = currentLocalState.accounts;
              let categories = currentLocalState.categories;
              let transactions = currentLocalState.transactions;
              let budgets = currentLocalState.budgets;
              let recurringRules = currentLocalState.recurringRules;
              let settings = cloudSettings;

              if (isNew) {
                if (categories.length === 0) categories = [...DEFAULT_CATEGORIES];
                if (accounts.length === 0) accounts = createDefaultAccounts();
                const todayYmd = getTodayLocal();
                const { newTransactions, updatedRules } = generateMissedOccurrences(
                  recurringRules,
                  transactions,
                  todayYmd
                );
                if (newTransactions.length > 0) {
                  transactions = [...transactions, ...newTransactions];
                }
                if (updatedRules.length > 0) {
                  const updatedMap = new Map(updatedRules.map((r) => [r.id, r]));
                  recurringRules = recurringRules.map((r) => updatedMap.get(r.id) ?? r);
                }

                await syncBatchEntities(profile.uid, {
                  setAccounts: accounts,
                  setCategories: categories,
                  setTransactions: transactions,
                  setBudgets: budgets,
                  setRecurringRules: recurringRules,
                });
              } else {
                const cloud = await loadAllCloudCollections(profile.uid);
                if (seq !== authEventSeq || isSigningOut || !auth.currentUser) {
                  if (!firstAuthEventResolved) {
                    firstAuthEventResolved = true;
                    resolve();
                  }
                  return;
                }
                accounts = cloud.accounts;
                categories = cloud.categories;
                transactions = cloud.transactions;
                budgets = cloud.budgets;
                recurringRules = cloud.recurringRules;

                const seededAccounts: Account[] = [];
                const seededCategories: Category[] = [];
                if (categories.length === 0) {
                  categories = [...DEFAULT_CATEGORIES];
                  seededCategories.push(...categories);
                }
                if (accounts.length === 0) {
                  accounts = createDefaultAccounts();
                  seededAccounts.push(...accounts);
                }

                const todayYmd = getTodayLocal();
                const { newTransactions, updatedRules } = generateMissedOccurrences(
                  recurringRules,
                  transactions,
                  todayYmd
                );
                if (newTransactions.length > 0) {
                  transactions = [...transactions, ...newTransactions];
                }
                if (updatedRules.length > 0) {
                  const updatedMap = new Map(updatedRules.map((r) => [r.id, r]));
                  recurringRules = recurringRules.map((r) => updatedMap.get(r.id) ?? r);
                }

                if (
                  seededAccounts.length > 0 ||
                  seededCategories.length > 0 ||
                  newTransactions.length > 0 ||
                  updatedRules.length > 0
                ) {
                  await syncBatchEntities(profile.uid, {
                    setAccounts: seededAccounts,
                    setCategories: seededCategories,
                    setTransactions: newTransactions,
                    setRecurringRules: updatedRules,
                  });
                }
              }

              if (seq !== authEventSeq || isSigningOut || !auth.currentUser) {
                if (!firstAuthEventResolved) {
                  firstAuthEventResolved = true;
                  resolve();
                }
                return;
              }

              await replaceLocalDexieCache({
                accounts,
                categories,
                transactions,
                budgets,
                recurringRules,
                settings,
              });

              if (seq !== authEventSeq || isSigningOut || !auth.currentUser) {
                if (!firstAuthEventResolved) {
                  firstAuthEventResolved = true;
                  resolve();
                }
                return;
              }

              applyThemeClass(settings.theme);
              applyCurrencySymbol(settings.currencySymbol);
              writeGuestModeFlag(false);

              set({
                authReady: true,
                user: profile,
                guestMode: false,
                fatalError: null,
                syncStatus: 'synced',
                lastSyncedAt: new Date().toISOString(),
                accounts,
                categories,
                transactions,
                budgets,
                recurringRules,
                settings,
                selectedPeriod: getPeriodForDate(getTodayLocal(), settings.monthStartDay),
              });

              detachCloudListeners();
              cloudUnsubscribe = subscribeCloudCollections(profile.uid, {
                onProfileOrSettings: (data) => {
                  if (seq !== authEventSeq || isSigningOut || !get().user) return;
                  const prev = get();
                  const nextSettings = parseUserSettingsFromProfile(data, prev.settings);
                  const nextName =
                    typeof data.displayName === 'string' && data.displayName.length > 0
                      ? data.displayName
                      : prev.user?.displayName ?? profile.displayName;
                  const nextPhoto =
                    typeof data.photoURL === 'string' && data.photoURL.length > 0
                      ? data.photoURL
                      : prev.user?.photoURL;
                  applyThemeClass(nextSettings.theme);
                  applyCurrencySymbol(nextSettings.currencySymbol);
                  db.settings.put(nextSettings).catch(() => {});
                  set({
                    settings: nextSettings,
                    user: prev.user
                      ? { ...prev.user, displayName: nextName, photoURL: nextPhoto }
                      : null,
                  });
                },
                onAccounts: (nextAccounts) => {
                  if (seq !== authEventSeq || isSigningOut || !get().user) return;
                  db.transaction('rw', db.accounts, async () => {
                    await db.accounts.clear();
                    if (nextAccounts.length > 0) await db.accounts.bulkPut(nextAccounts);
                  }).catch(() => {});
                  set({ accounts: nextAccounts });
                },
                onCategories: (nextCategories) => {
                  if (seq !== authEventSeq || isSigningOut || !get().user) return;
                  db.transaction('rw', db.categories, async () => {
                    await db.categories.clear();
                    if (nextCategories.length > 0) await db.categories.bulkPut(nextCategories);
                  }).catch(() => {});
                  set({ categories: nextCategories });
                },
                onTransactions: (nextTransactions) => {
                  if (seq !== authEventSeq || isSigningOut || !get().user) return;
                  db.transaction('rw', db.transactions, async () => {
                    await db.transactions.clear();
                    if (nextTransactions.length > 0)
                      await db.transactions.bulkPut(nextTransactions);
                  }).catch(() => {});
                  set({ transactions: nextTransactions });
                },
                onBudgets: (nextBudgets) => {
                  if (seq !== authEventSeq || isSigningOut || !get().user) return;
                  db.transaction('rw', db.budgets, async () => {
                    await db.budgets.clear();
                    if (nextBudgets.length > 0) await db.budgets.bulkPut(nextBudgets);
                  }).catch(() => {});
                  set({ budgets: nextBudgets });
                },
                onRecurringRules: (nextRules) => {
                  if (seq !== authEventSeq || isSigningOut || !get().user) return;
                  db.transaction('rw', db.recurringRules, async () => {
                    await db.recurringRules.clear();
                    if (nextRules.length > 0) await db.recurringRules.bulkPut(nextRules);
                  }).catch(() => {});
                  set({ recurringRules: nextRules });
                },
              });
            } catch (err) {
              if (
                seq !== authEventSeq ||
                shouldIgnoreFirestoreError({
                  isSubscribed: true,
                  hasAuthUser: Boolean(auth.currentUser),
                  isSigningOut,
                  error: err,
                })
              ) {
                set({ authReady: true, syncStatus: 'idle' });
              } else {
                set({
                  authReady: true,
                  syncStatus: 'error',
                  fatalError: err instanceof Error ? err : new Error(String(err)),
                });
              }
            }

            if (!firstAuthEventResolved) {
              firstAuthEventResolved = true;
              resolve();
            }
          });
        });
      })();

      return initPromise;
    },

    signInWithGoogle: async (preferredDisplayName) => {
      set({ authLoading: true, authError: null, fatalError: null });
      pendingPreferredDisplayName = preferredDisplayName?.trim() || undefined;
      try {
        await signInWithPopup(auth, googleProvider);
        set({ authLoading: false, authError: null });
        return true;
      } catch (error) {
        pendingPreferredDisplayName = undefined;
        set({
          authLoading: false,
          authError: formatAuthError(error),
        });
        return false;
      }
    },

    signOutUser: async () => {
      isSigningOut = true;
      authEventSeq += 1;
      pendingPreferredDisplayName = undefined;
      detachCloudListeners();
      writeGuestModeFlag(false);
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }

      const cleanState = buildSignedOutCacheState(get().settings.theme);
      applyCurrencySymbol(cleanState.settings.currencySymbol);

      // Clear user session & fatalError immediately so protected UI exits cleanly
      set({
        authReady: true,
        user: null,
        guestMode: false,
        authLoading: false,
        authError: null,
        fatalError: null,
        syncStatus: 'idle',
        lastSyncedAt: null,
        toast: null,
        transactionModal: {
          isOpen: false,
          editingTransaction: null,
          defaultType: 'expense',
        },
        accounts: cleanState.accounts,
        categories: cleanState.categories,
        transactions: cleanState.transactions,
        budgets: cleanState.budgets,
        recurringRules: cleanState.recurringRules,
        settings: cleanState.settings,
        selectedPeriod: getPeriodForDate(getTodayLocal(), cleanState.settings.monthStartDay),
      });

      try {
        try {
          await signOut(auth);
        } catch (err) {
          console.warn('Firebase signOut completed with fallback:', err);
        }

        try {
          await replaceLocalDexieCache(cleanState);
        } catch (err) {
          console.warn('Local cache reset skipped during sign-out:', err);
        }
      } finally {
        isSigningOut = false;
      }
    },

    enterGuestMode: () => {
      writeGuestModeFlag(true);
      set({ guestMode: true, authError: null, fatalError: null });
    },

    clearAuthError: () => set({ authError: null }),

    clearFatalError: () => set({ fatalError: null, syncStatus: 'idle' }),

    updateProfileDisplayName: async (displayName) => {
      const trimmed = displayName.trim().slice(0, 80);
      if (!trimmed) return;
      const currentUser = get().user;
      if (!currentUser) return;

      set({
        user: { ...currentUser, displayName: trimmed },
      });

      if (auth.currentUser) {
        try {
          await updateProfile(auth.currentUser, { displayName: trimmed });
        } catch {
          // Non-fatal if Firebase Auth profile display name update is skipped
        }
      }

      await runCloudSync(() => updateUserProfileFields(currentUser.uid, { displayName: trimmed }));
      get().showToast({ message: 'Profile name saved', tone: 'success' }, 2500);
    },

    setSelectedPeriod: (periodMonth) => set({ selectedPeriod: periodMonth }),

    showToast: (toast, durationMs = 4500) => {
      if (toastTimer) clearTimeout(toastTimer);
      const id = crypto.randomUUID();
      set({ toast: { ...toast, id } });
      toastTimer = setTimeout(() => {
        if (get().toast?.id === id) {
          set({ toast: null });
        }
      }, durationMs);
    },

    dismissToast: () => {
      if (toastTimer) clearTimeout(toastTimer);
      set({ toast: null });
    },

    openAddTransaction: (defaultType = 'expense') =>
      set({
        transactionModal: {
          isOpen: true,
          editingTransaction: null,
          defaultType,
        },
      }),

    openEditTransaction: (tx) =>
      set({
        transactionModal: {
          isOpen: true,
          editingTransaction: tx,
          defaultType: tx.type,
        },
      }),

    closeTransactionModal: () =>
      set((state) => ({
        transactionModal: {
          ...state.transactionModal,
          isOpen: false,
          editingTransaction: null,
        },
      })),

    saveTransaction: async (input, existingId) => {
      const nowIso = new Date().toISOString();
      const { transactions, settings, user } = get();

      if (existingId) {
        const prev = transactions.find((t) => t.id === existingId);
        const updated: Transaction = {
          ...input,
          id: existingId,
          createdAt: prev?.createdAt ?? nowIso,
          updatedAt: nowIso,
        };
        await db.transactions.put(updated);
        set({
          transactions: transactions.map((t) => (t.id === existingId ? updated : t)),
        });
        if (user) {
          await runCloudSync(() => syncSaveTransaction(user.uid, updated));
        }
      } else {
        const created: Transaction = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const nextSettings: AppSettings = {
          ...settings,
          lastUsedAccountId: input.accountId,
        };
        await db.transaction('rw', db.transactions, db.settings, async () => {
          await db.transactions.add(created);
          await db.settings.put(nextSettings);
        });
        set({
          transactions: [created, ...transactions],
          settings: nextSettings,
        });
        if (user) {
          await runCloudSync(async () => {
            await syncSaveTransaction(user.uid, created);
            await updateUserProfileFields(user.uid, { lastUsedAccountId: input.accountId });
          });
        }
      }
    },

    deleteTransaction: async (id) => {
      const prev = get().transactions.find((t) => t.id === id);
      if (!prev) return;
      const user = get().user;

      await db.transactions.delete(id);
      set({
        transactions: get().transactions.filter((t) => t.id !== id),
      });
      if (user) {
        await runCloudSync(() => syncDeleteTransaction(user.uid, id));
      }

      get().showToast(
        {
          message: 'Transaction deleted',
          tone: 'info',
          undoActionLabel: 'Undo',
          onUndo: async () => {
            await db.transactions.put(prev);
            set({
              transactions: [prev, ...get().transactions.filter((t) => t.id !== prev.id)],
            });
            const activeUser = get().user;
            if (activeUser) {
              await runCloudSync(() => syncSaveTransaction(activeUser.uid, prev));
            }
            get().dismissToast();
          },
        },
        6000
      );
    },

    saveAccount: async (accountInput, existingId) => {
      const nowIso = new Date().toISOString();
      const { accounts, user } = get();
      if (existingId) {
        const prev = accounts.find((a) => a.id === existingId);
        const updated: Account = {
          ...accountInput,
          id: existingId,
          archived: prev?.archived,
          createdAt: prev?.createdAt ?? nowIso,
        };
        await db.accounts.put(updated);
        set({ accounts: accounts.map((a) => (a.id === existingId ? updated : a)) });
        if (user) {
          await runCloudSync(() => syncSaveAccount(user.uid, updated));
        }
        return updated;
      } else {
        const created: Account = {
          ...accountInput,
          id: crypto.randomUUID(),
          createdAt: nowIso,
        };
        await db.accounts.add(created);
        set({ accounts: [...accounts, created] });
        if (user) {
          await runCloudSync(() => syncSaveAccount(user.uid, created));
        }
        return created;
      }
    },

    archiveAccount: async (id) => {
      const acc = get().accounts.find((a) => a.id === id);
      if (!acc) return;
      const updated = { ...acc, archived: true };
      await db.accounts.put(updated);
      set({ accounts: get().accounts.map((a) => (a.id === id ? updated : a)) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncSaveAccount(user.uid, updated));
      }
    },

    unarchiveAccount: async (id) => {
      const acc = get().accounts.find((a) => a.id === id);
      if (!acc) return;
      const updated = { ...acc, archived: false };
      await db.accounts.put(updated);
      set({ accounts: get().accounts.map((a) => (a.id === id ? updated : a)) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncSaveAccount(user.uid, updated));
      }
    },

    reassignAndDeleteAccount: async (fromAccountId, toAccountId) => {
      const { transactions, recurringRules, accounts, settings, user } = get();
      const updatedTx: Transaction[] = [];
      for (const tx of transactions) {
        let changed = false;
        const next = { ...tx };
        if (next.accountId === fromAccountId) {
          next.accountId = toAccountId;
          changed = true;
        }
        if (next.toAccountId === fromAccountId) {
          next.toAccountId = toAccountId;
          changed = true;
        }
        if (changed) {
          next.updatedAt = new Date().toISOString();
          updatedTx.push(next);
        }
      }

      const updatedRules: RecurringRule[] = [];
      for (const rule of recurringRules) {
        let changed = false;
        const nextTemplate = { ...rule.template };
        if (nextTemplate.accountId === fromAccountId) {
          nextTemplate.accountId = toAccountId;
          changed = true;
        }
        if (nextTemplate.toAccountId === fromAccountId) {
          nextTemplate.toAccountId = toAccountId;
          changed = true;
        }
        if (changed) {
          updatedRules.push({ ...rule, template: nextTemplate });
        }
      }

      const nextSettings =
        settings.lastUsedAccountId === fromAccountId
          ? { ...settings, lastUsedAccountId: toAccountId }
          : settings;

      await db.transaction(
        'rw',
        db.transactions,
        db.recurringRules,
        db.accounts,
        db.settings,
        async () => {
          if (updatedTx.length > 0) await db.transactions.bulkPut(updatedTx);
          if (updatedRules.length > 0) await db.recurringRules.bulkPut(updatedRules);
          await db.accounts.delete(fromAccountId);
          await db.settings.put(nextSettings);
        }
      );

      const txMap = new Map(updatedTx.map((t) => [t.id, t]));
      const ruleMap = new Map(updatedRules.map((r) => [r.id, r]));

      set({
        transactions: transactions.map((t) => txMap.get(t.id) ?? t),
        recurringRules: recurringRules.map((r) => ruleMap.get(r.id) ?? r),
        accounts: accounts.filter((a) => a.id !== fromAccountId),
        settings: nextSettings,
      });

      if (user) {
        await runCloudSync(async () => {
          await syncBatchEntities(user.uid, {
            setTransactions: updatedTx,
            setRecurringRules: updatedRules,
            deleteAccountIds: [fromAccountId],
          });
          if (settings.lastUsedAccountId === fromAccountId) {
            await updateUserProfileFields(user.uid, { lastUsedAccountId: toAccountId });
          }
        });
      }
    },

    deleteUnusedAccount: async (id) => {
      await db.accounts.delete(id);
      set({ accounts: get().accounts.filter((a) => a.id !== id) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncDeleteAccount(user.uid, id));
      }
    },

    saveCategory: async (catInput, existingId) => {
      const { categories, user } = get();
      if (existingId) {
        const prev = categories.find((c) => c.id === existingId);
        const updated: Category = {
          ...catInput,
          id: existingId,
          archived: prev?.archived,
          isDefault: prev?.isDefault,
        };
        await db.categories.put(updated);
        set({ categories: categories.map((c) => (c.id === existingId ? updated : c)) });
        if (user) {
          await runCloudSync(() => syncSaveCategory(user.uid, updated));
        }
        return updated;
      } else {
        const created: Category = {
          ...catInput,
          id: crypto.randomUUID(),
          isDefault: false,
        };
        await db.categories.add(created);
        set({ categories: [...categories, created] });
        if (user) {
          await runCloudSync(() => syncSaveCategory(user.uid, created));
        }
        return created;
      }
    },

    archiveCategory: async (id) => {
      const cat = get().categories.find((c) => c.id === id);
      if (!cat) return;
      const updated = { ...cat, archived: true };
      await db.categories.put(updated);
      set({ categories: get().categories.map((c) => (c.id === id ? updated : c)) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncSaveCategory(user.uid, updated));
      }
    },

    unarchiveCategory: async (id) => {
      const cat = get().categories.find((c) => c.id === id);
      if (!cat) return;
      const updated = { ...cat, archived: false };
      await db.categories.put(updated);
      set({ categories: get().categories.map((c) => (c.id === id ? updated : c)) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncSaveCategory(user.uid, updated));
      }
    },

    reassignAndDeleteCategory: async (fromCategoryId, toCategoryId) => {
      const { transactions, budgets, recurringRules, categories, user } = get();
      const updatedTx = transactions
        .filter((t) => t.categoryId === fromCategoryId)
        .map((t) => ({ ...t, categoryId: toCategoryId, updatedAt: new Date().toISOString() }));

      const updatedRules = recurringRules
        .filter((r) => r.template.categoryId === fromCategoryId)
        .map((r) => ({ ...r, template: { ...r.template, categoryId: toCategoryId } }));

      const deletedBudgetIds = budgets
        .filter((b) => b.categoryId === fromCategoryId)
        .map((b) => b.id);

      await db.transaction(
        'rw',
        db.transactions,
        db.budgets,
        db.recurringRules,
        db.categories,
        async () => {
          if (updatedTx.length > 0) await db.transactions.bulkPut(updatedTx);
          if (updatedRules.length > 0) await db.recurringRules.bulkPut(updatedRules);
          if (deletedBudgetIds.length > 0) await db.budgets.bulkDelete(deletedBudgetIds);
          await db.categories.delete(fromCategoryId);
        }
      );

      const txMap = new Map(updatedTx.map((t) => [t.id, t]));
      const ruleMap = new Map(updatedRules.map((r) => [r.id, r]));

      set({
        transactions: transactions.map((t) => txMap.get(t.id) ?? t),
        recurringRules: recurringRules.map((r) => ruleMap.get(r.id) ?? r),
        budgets: budgets.filter((b) => b.categoryId !== fromCategoryId),
        categories: categories.filter((c) => c.id !== fromCategoryId),
      });

      if (user) {
        await runCloudSync(() =>
          syncBatchEntities(user.uid, {
            setTransactions: updatedTx,
            setRecurringRules: updatedRules,
            deleteBudgetIds: deletedBudgetIds,
            deleteCategoryIds: [fromCategoryId],
          })
        );
      }
    },

    deleteUnusedCategory: async (id) => {
      await db.categories.delete(id);
      set({ categories: get().categories.filter((c) => c.id !== id) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncDeleteCategory(user.uid, id));
      }
    },

    upsertBudget: async (categoryId, month, limit) => {
      const existing = get().budgets.find((b) => b.categoryId === categoryId && b.month === month);
      const budget: Budget = existing
        ? { ...existing, limit }
        : { id: crypto.randomUUID(), categoryId, month, limit };

      await db.budgets.put(budget);
      set({
        budgets: existing
          ? get().budgets.map((b) => (b.id === existing.id ? budget : b))
          : [...get().budgets, budget],
      });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncSaveBudget(user.uid, budget));
      }
    },

    deleteBudget: async (id) => {
      await db.budgets.delete(id);
      set({ budgets: get().budgets.filter((b) => b.id !== id) });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncDeleteBudget(user.uid, id));
      }
    },

    copyLastMonthBudgets: async (targetMonth) => {
      const match = /^(\d{4})-(\d{2})$/.exec(targetMonth);
      if (!match) return 0;
      let y = Number(match[1]);
      let m = Number(match[2]) - 1;
      if (m === 0) {
        m = 12;
        y -= 1;
      }
      const prevMonth = `${y}-${String(m).padStart(2, '0')}`;

      const budgets = get().budgets;
      const prevBudgets = budgets.filter((b) => b.month === prevMonth);
      if (prevBudgets.length === 0) return 0;

      const existingTargets = new Set(
        budgets.filter((b) => b.month === targetMonth).map((b) => b.categoryId)
      );

      const toCreate: Budget[] = prevBudgets
        .filter((pb) => !existingTargets.has(pb.categoryId))
        .map((pb) => ({
          id: crypto.randomUUID(),
          categoryId: pb.categoryId,
          month: targetMonth,
          limit: pb.limit,
        }));

      if (toCreate.length > 0) {
        await db.budgets.bulkAdd(toCreate);
        set({ budgets: [...budgets, ...toCreate] });
        const user = get().user;
        if (user) {
          await runCloudSync(() => syncBatchEntities(user.uid, { setBudgets: toCreate }));
        }
      }
      return toCreate.length;
    },

    saveRecurringRule: async (ruleInput, existingId) => {
      const { recurringRules: rules, user } = get();
      const rule: RecurringRule = {
        ...ruleInput,
        id: existingId ?? crypto.randomUUID(),
      };
      await db.recurringRules.put(rule);
      let nextRules = existingId
        ? rules.map((r) => (r.id === existingId ? rule : r))
        : [...rules, rule];

      const todayYmd = getTodayLocal();
      const { newTransactions, updatedRules } = generateMissedOccurrences(
        [rule],
        get().transactions,
        todayYmd
      );

      if (newTransactions.length > 0 || updatedRules.length > 0) {
        await db.transaction('rw', db.transactions, db.recurringRules, async () => {
          if (newTransactions.length > 0) await db.transactions.bulkAdd(newTransactions);
          if (updatedRules.length > 0) await db.recurringRules.bulkPut(updatedRules);
        });
        const updatedMap = new Map(updatedRules.map((r) => [r.id, r]));
        nextRules = nextRules.map((r) => updatedMap.get(r.id) ?? r);
        set({
          recurringRules: nextRules,
          transactions: [...newTransactions, ...get().transactions],
        });
        if (user) {
          const finalRule = updatedMap.get(rule.id) ?? rule;
          await runCloudSync(() =>
            syncBatchEntities(user.uid, {
              setRecurringRules: [finalRule],
              setTransactions: newTransactions,
            })
          );
        }
      } else {
        set({ recurringRules: nextRules });
        if (user) {
          await runCloudSync(() => syncSaveRecurringRule(user.uid, rule));
        }
      }
    },

    toggleRecurringRule: async (id) => {
      const rule = get().recurringRules.find((r) => r.id === id);
      if (!rule) return;
      const updated = { ...rule, active: !rule.active };
      await db.recurringRules.put(updated);
      set({
        recurringRules: get().recurringRules.map((r) => (r.id === id ? updated : r)),
      });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncSaveRecurringRule(user.uid, updated));
      }
    },

    deleteRecurringRule: async (id) => {
      await db.recurringRules.delete(id);
      set({
        recurringRules: get().recurringRules.filter((r) => r.id !== id),
      });
      const user = get().user;
      if (user) {
        await runCloudSync(() => syncDeleteRecurringRule(user.uid, id));
      }
    },

    updateSettings: async (patch) => {
      const next = { ...get().settings, ...patch, id: 'app' as const };
      await db.settings.put(next);
      if (patch.theme) {
        applyThemeClass(patch.theme);
      }
      if (patch.currencySymbol !== undefined) {
        applyCurrencySymbol(next.currencySymbol);
      }
      const nextPeriod =
        patch.monthStartDay !== undefined
          ? getPeriodForDate(getTodayLocal(), next.monthStartDay)
          : get().selectedPeriod;

      set({ settings: next, selectedPeriod: nextPeriod });
      const user = get().user;
      if (user) {
        await runCloudSync(() => updateUserProfileFields(user.uid, patch));
      }
    },

    setTheme: async (theme) => {
      await get().updateSettings({ theme });
    },

    completeOnboarding: async (opts) => {
      const nowIso = new Date().toISOString();
      const { settings, accounts, budgets, user } = get();
      const prevAccountIds = accounts.map((a) => a.id);
      const nextSettings: AppSettings = {
        ...settings,
        currency: opts?.currency ?? settings.currency,
        currencySymbol: opts?.currencySymbol ?? settings.currencySymbol,
        onboardingCompleted: true,
      };

      let nextAccounts = accounts;
      let accountsReplaced = false;
      if (opts?.accounts && opts.accounts.length > 0) {
        accountsReplaced = true;
        nextAccounts = buildOnboardedAccounts(
          opts.accounts,
          accounts,
          nowIso,
          () => crypto.randomUUID()
        );
        nextSettings.lastUsedAccountId = nextAccounts[0]?.id;
      }

      const currentPeriod = getPeriodForDate(getTodayLocal(), nextSettings.monthStartDay);
      let nextBudgets = budgets;
      const addedBudgets: Budget[] = [];
      if (opts?.budgets && opts.budgets.length > 0) {
        for (const b of opts.budgets) {
          addedBudgets.push({
            id: crypto.randomUUID(),
            categoryId: b.categoryId,
            month: currentPeriod,
            limit: b.limit,
          });
        }
        nextBudgets = [...budgets, ...addedBudgets];
      }

      await db.transaction('rw', db.accounts, db.budgets, db.settings, async () => {
        if (accountsReplaced) {
          await db.accounts.clear();
          await db.accounts.bulkPut(nextAccounts);
        }
        if (addedBudgets.length > 0) {
          await db.budgets.bulkPut(nextBudgets);
        }
        await db.settings.put(nextSettings);
      });

      applyCurrencySymbol(nextSettings.currencySymbol);
      set({
        accounts: nextAccounts,
        budgets: nextBudgets,
        settings: nextSettings,
        selectedPeriod: currentPeriod,
      });

      if (user) {
        await runCloudSync(async () => {
          const nextIds = new Set(nextAccounts.map((a) => a.id));
          await syncBatchEntities(user.uid, {
            setAccounts: accountsReplaced ? nextAccounts : undefined,
            deleteAccountIds: accountsReplaced
              ? prevAccountIds.filter((id) => !nextIds.has(id))
              : undefined,
            setBudgets: addedBudgets,
          });
          await updateUserProfileFields(user.uid, {
            currency: nextSettings.currency,
            currencySymbol: nextSettings.currencySymbol,
            onboardingCompleted: true,
            lastUsedAccountId: nextSettings.lastUsedAccountId,
          });
        });
      }
    },

    loadSampleData: async () => {
      const { settings, accounts, categories, transactions, budgets, recurringRules, user } = get();
      const dataset = buildSampleDataset(settings.monthStartDay);

      const usedAccountIds = new Set<string>();
      for (const tx of transactions) {
        usedAccountIds.add(tx.accountId);
        if (tx.toAccountId) usedAccountIds.add(tx.toAccountId);
      }

      const defaultIds = new Set(['acc-bank', 'acc-upi', 'acc-cash']);
      const cleanAccounts = accounts.filter(
        (a) =>
          !a.id.startsWith('sample-') &&
          !(defaultIds.has(a.id) && a.openingBalance === 0 && !usedAccountIds.has(a.id))
      );
      const cleanTransactions = transactions.filter((t) => !t.isSample && !t.id.startsWith('sample-'));
      const cleanBudgets = budgets.filter((b) => !b.id.startsWith('sample-'));
      const cleanRules = recurringRules.filter((r) => !r.id.startsWith('sample-'));

      const nextAccounts = preserveCreatedAtForAccounts(
        [...cleanAccounts, ...dataset.accounts],
        accounts
      );
      const nextTransactions = preserveCreatedAtForTransactions(
        [...cleanTransactions, ...dataset.transactions],
        transactions
      );
      const nextBudgets = [...cleanBudgets, ...dataset.budgets];
      const nextRules = [...cleanRules, ...dataset.recurringRules];
      const nextSettings: AppSettings = {
        ...settings,
        onboardingCompleted: true,
        lastUsedAccountId: 'sample-acc-upi',
      };

      await db.transaction(
        'rw',
        db.accounts,
        db.transactions,
        db.budgets,
        db.recurringRules,
        db.settings,
        async () => {
          await db.accounts.clear();
          await db.accounts.bulkPut(nextAccounts);
          await db.transactions.clear();
          await db.transactions.bulkPut(nextTransactions);
          await db.budgets.clear();
          await db.budgets.bulkPut(nextBudgets);
          await db.recurringRules.clear();
          await db.recurringRules.bulkPut(nextRules);
          await db.settings.put(nextSettings);
        }
      );

      set({
        accounts: nextAccounts,
        transactions: nextTransactions,
        budgets: nextBudgets,
        recurringRules: nextRules,
        settings: nextSettings,
        selectedPeriod: getPeriodForDate(getTodayLocal(), nextSettings.monthStartDay),
      });

      if (user) {
        await runCloudSync(() =>
          replaceAllCloudCollections(
            user.uid,
            {
              accounts: nextAccounts,
              categories,
              transactions: nextTransactions,
              budgets: nextBudgets,
              recurringRules: nextRules,
              settings: nextSettings,
            },
            { accounts, categories, transactions, budgets, recurringRules }
          )
        );
      }
    },

    removeSampleData: async () => {
      const { accounts, categories, transactions, budgets, recurringRules, settings, user } = get();
      const nextTransactions = transactions.filter((t) => !t.isSample && !t.id.startsWith('sample-'));
      const nextAccounts = accounts.filter((a) => !a.id.startsWith('sample-'));
      const nextBudgets = budgets.filter((b) => !b.id.startsWith('sample-'));
      const nextRules = recurringRules.filter((r) => !r.id.startsWith('sample-'));

      const ensuredAccounts =
        nextAccounts.length > 0
          ? nextAccounts
          : preserveCreatedAtForAccounts(createDefaultAccounts(), accounts);
      const nextSettings: AppSettings = {
        ...settings,
        lastUsedAccountId: ensuredAccounts[0]?.id,
      };

      await db.transaction(
        'rw',
        db.accounts,
        db.transactions,
        db.budgets,
        db.recurringRules,
        db.settings,
        async () => {
          await db.accounts.clear();
          await db.accounts.bulkPut(ensuredAccounts);
          await db.transactions.clear();
          if (nextTransactions.length > 0) await db.transactions.bulkPut(nextTransactions);
          await db.budgets.clear();
          if (nextBudgets.length > 0) await db.budgets.bulkPut(nextBudgets);
          await db.recurringRules.clear();
          if (nextRules.length > 0) await db.recurringRules.bulkPut(nextRules);
          await db.settings.put(nextSettings);
        }
      );

      set({
        accounts: ensuredAccounts,
        transactions: nextTransactions,
        budgets: nextBudgets,
        recurringRules: nextRules,
        settings: nextSettings,
      });

      if (user) {
        await runCloudSync(() =>
          replaceAllCloudCollections(
            user.uid,
            {
              accounts: ensuredAccounts,
              categories,
              transactions: nextTransactions,
              budgets: nextBudgets,
              recurringRules: nextRules,
              settings: nextSettings,
            },
            { accounts, categories, transactions, budgets, recurringRules }
          )
        );
      }
    },

    exportBackup: () => {
      const { accounts, categories, transactions, budgets, recurringRules, settings } = get();
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        accounts,
        categories,
        transactions,
        budgets,
        recurringRules,
        settings,
      };
    },

    restoreBackup: async (payload) => {
      const prev = get();
      const restoredAccounts = preserveCreatedAtForAccounts(payload.accounts, prev.accounts);
      const restoredTransactions = preserveCreatedAtForTransactions(
        payload.transactions,
        prev.transactions
      );
      const normalizedPayload = {
        ...payload,
        accounts: restoredAccounts,
        transactions: restoredTransactions,
      };

      await replaceLocalDexieCache({
        accounts: restoredAccounts,
        categories: normalizedPayload.categories,
        transactions: restoredTransactions,
        budgets: normalizedPayload.budgets,
        recurringRules: normalizedPayload.recurringRules,
        settings: normalizedPayload.settings,
      });

      applyThemeClass(normalizedPayload.settings.theme);
      applyCurrencySymbol(normalizedPayload.settings.currencySymbol);
      set({
        accounts: restoredAccounts,
        categories: normalizedPayload.categories,
        transactions: restoredTransactions,
        budgets: normalizedPayload.budgets,
        recurringRules: normalizedPayload.recurringRules,
        settings: normalizedPayload.settings,
        selectedPeriod: getPeriodForDate(
          getTodayLocal(),
          normalizedPayload.settings.monthStartDay
        ),
      });

      if (prev.user) {
        await runCloudSync(() =>
          replaceAllCloudCollections(prev.user!.uid, normalizedPayload, {
            accounts: prev.accounts,
            categories: prev.categories,
            transactions: prev.transactions,
            budgets: prev.budgets,
            recurringRules: prev.recurringRules,
          })
        );
      }
    },

    resetAllData: async () => {
      const prev = get();
      const defaultAccounts = preserveCreatedAtForAccounts(createDefaultAccounts(), prev.accounts);
      const nextSettings: AppSettings = {
        ...DEFAULT_SETTINGS,
        theme: prev.settings.theme,
        onboardingCompleted: true,
        lastUsedAccountId: defaultAccounts[0].id,
      };

      await replaceLocalDexieCache({
        accounts: defaultAccounts,
        categories: [...DEFAULT_CATEGORIES],
        transactions: [],
        budgets: [],
        recurringRules: [],
        settings: nextSettings,
      });

      applyCurrencySymbol(nextSettings.currencySymbol);
      set({
        accounts: defaultAccounts,
        categories: [...DEFAULT_CATEGORIES],
        transactions: [],
        budgets: [],
        recurringRules: [],
        settings: nextSettings,
        selectedPeriod: getPeriodForDate(getTodayLocal(), nextSettings.monthStartDay),
      });

      if (prev.user) {
        await runCloudSync(() =>
          replaceAllCloudCollections(
            prev.user!.uid,
            {
              accounts: defaultAccounts,
              categories: [...DEFAULT_CATEGORIES],
              transactions: [],
              budgets: [],
              recurringRules: [],
              settings: nextSettings,
            },
            {
              accounts: prev.accounts,
              categories: prev.categories,
              transactions: prev.transactions,
              budgets: prev.budgets,
              recurringRules: prev.recurringRules,
            }
          )
        );
      }
    },
  };
});
