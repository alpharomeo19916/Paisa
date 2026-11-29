import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  Account,
  AppSettings,
  Budget,
  Category,
  RecurringRule,
  Transaction,
  UserProfile,
} from '../types';
import { auth, firestoreDb, handleFirestoreError, OperationType } from '../lib/firebase';
import { shouldIgnoreFirestoreError } from '../logic/authSession';
import {
  preserveCreatedAtForAccounts,
  preserveCreatedAtForTransactions,
} from '../logic/cloudSyncHelpers';
import {
  buildAccountPayload,
  buildBudgetPayload,
  buildCategoryPayload,
  buildRecurringRulePayload,
  buildTransactionPayload,
  buildUserProfileCreatePayload,
  parseAccountDoc,
  parseBudgetDoc,
  parseCategoryDoc,
  parseRecurringRuleDoc,
  parseTransactionDoc,
  parseUserSettingsFromProfile,
  sanitizeId,
  truncateStr,
} from './firestoreMappers';

export interface CloudUserBundle {
  profile: UserProfile;
  settings: AppSettings;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
}

interface BatchWriteOp {
  kind: 'set' | 'delete';
  subcollection: 'accounts' | 'categories' | 'transactions' | 'budgets' | 'recurringRules';
  docId: string;
  data?: Record<string, unknown>;
}

async function commitBatchedOps(uid: string, ops: BatchWriteOp[]): Promise<void> {
  if (ops.length === 0) return;
  const safeUid = sanitizeId(uid);
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(firestoreDb);
    for (const op of chunk) {
      const ref = doc(firestoreDb, 'users', safeUid, op.subcollection, sanitizeId(op.docId));
      if (op.kind === 'set' && op.data) {
        batch.set(ref, op.data);
      } else if (op.kind === 'delete') {
        batch.delete(ref);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}`);
    }
  }
}

export async function ensureUserProfileDoc(
  profile: UserProfile,
  fallbackSettings: AppSettings,
  preferredDisplayName?: string
): Promise<{ profile: UserProfile; settings: AppSettings; isNew: boolean }> {
  const safeUid = sanitizeId(profile.uid);
  const userPath = `users/${safeUid}`;
  const userRef = doc(firestoreDb, 'users', safeUid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    const chosenName =
      preferredDisplayName && preferredDisplayName.trim().length > 0
        ? preferredDisplayName.trim()
        : profile.displayName || profile.email.split('@')[0] || 'Budget User';
    const nextProfile: UserProfile = {
      ...profile,
      uid: safeUid,
      displayName: truncateStr(chosenName, 80),
    };
    const payload = buildUserProfileCreatePayload(nextProfile, fallbackSettings, serverTimestamp());
    try {
      await setDoc(userRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return { profile: nextProfile, settings: fallbackSettings, isNew: true };
  }

  const data = snap.data() as Record<string, unknown>;
  const existingSettings = parseUserSettingsFromProfile(data, fallbackSettings);
  let displayName =
    typeof data.displayName === 'string' && data.displayName.trim().length > 0
      ? data.displayName
      : profile.displayName;
  const photoURL =
    typeof data.photoURL === 'string' && data.photoURL.length > 0
      ? data.photoURL
      : profile.photoURL;

  if (preferredDisplayName && preferredDisplayName.trim().length > 0) {
    const clean = truncateStr(preferredDisplayName.trim(), 80);
    if (clean !== displayName) {
      displayName = clean;
      try {
        await updateDoc(userRef, {
          displayName: clean,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }
  }

  return {
    profile: {
      uid: safeUid,
      displayName,
      email: typeof data.email === 'string' ? data.email : profile.email,
      photoURL,
    },
    settings: existingSettings,
    isNew: false,
  };
}

export async function updateUserProfileFields(
  uid: string,
  patch: Partial<{
    displayName: string;
    photoURL: string;
    currency: string;
    currencySymbol: string;
    monthStartDay: number;
    theme: 'light' | 'dark';
    onboardingCompleted: boolean;
    lastUsedAccountId: string;
  }>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const userPath = `users/${safeUid}`;
  const userRef = doc(firestoreDb, 'users', safeUid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.displayName !== undefined) {
    payload.displayName = truncateStr(patch.displayName.trim() || 'Budget User', 80);
  }
  if (patch.photoURL !== undefined && patch.photoURL.trim().length > 0) {
    payload.photoURL = truncateStr(patch.photoURL.trim(), 500);
  }
  if (patch.currency !== undefined) {
    payload.currency = truncateStr(patch.currency, 10);
  }
  if (patch.currencySymbol !== undefined) {
    payload.currencySymbol = truncateStr(patch.currencySymbol, 5);
  }
  if (patch.monthStartDay !== undefined) {
    payload.monthStartDay = Math.min(31, Math.max(1, Math.round(patch.monthStartDay)));
  }
  if (patch.theme !== undefined) {
    payload.theme = patch.theme === 'dark' ? 'dark' : 'light';
  }
  if (patch.onboardingCompleted !== undefined) {
    payload.onboardingCompleted = Boolean(patch.onboardingCompleted);
  }
  if (patch.lastUsedAccountId !== undefined && patch.lastUsedAccountId.trim().length > 0) {
    payload.lastUsedAccountId = sanitizeId(patch.lastUsedAccountId);
  }

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

async function fetchOwnedSubcollection<T>(
  uid: string,
  sub: 'accounts' | 'categories' | 'transactions' | 'budgets' | 'recurringRules',
  parser: (data: Record<string, unknown>) => T
): Promise<T[]> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/${sub}`;
  try {
    const q = query(collection(firestoreDb, 'users', safeUid, sub), where('uid', '==', safeUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => parser(d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllCloudCollections(uid: string): Promise<{
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
}> {
  const [accounts, categories, transactions, budgets, recurringRules] = await Promise.all([
    fetchOwnedSubcollection(uid, 'accounts', parseAccountDoc),
    fetchOwnedSubcollection(uid, 'categories', parseCategoryDoc),
    fetchOwnedSubcollection(uid, 'transactions', parseTransactionDoc),
    fetchOwnedSubcollection(uid, 'budgets', parseBudgetDoc),
    fetchOwnedSubcollection(uid, 'recurringRules', parseRecurringRuleDoc),
  ]);
  return { accounts, categories, transactions, budgets, recurringRules };
}

export function subscribeCloudCollections(
  uid: string,
  handlers: {
    onProfileOrSettings: (data: Record<string, unknown>) => void;
    onAccounts: (accounts: Account[]) => void;
    onCategories: (categories: Category[]) => void;
    onTransactions: (transactions: Transaction[]) => void;
    onBudgets: (budgets: Budget[]) => void;
    onRecurringRules: (rules: RecurringRule[]) => void;
  }
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const unsubs: Unsubscribe[] = [];
  let active = true;

  unsubs.push(
    onSnapshot(
      doc(firestoreDb, 'users', safeUid),
      (snap) => {
        if (!active || !auth.currentUser) return;
        if (snap.exists()) {
          handlers.onProfileOrSettings(snap.data() as Record<string, unknown>);
        }
      },
      (err) => {
        if (
          shouldIgnoreFirestoreError({
            isSubscribed: active,
            hasAuthUser: Boolean(auth.currentUser),
            isSigningOut: false,
            error: err,
          })
        ) {
          return;
        }
        handleFirestoreError(err, OperationType.GET, `users/${safeUid}`);
      }
    )
  );

  const watchSub = <T,>(
    sub: 'accounts' | 'categories' | 'transactions' | 'budgets' | 'recurringRules',
    parser: (data: Record<string, unknown>) => T,
    cb: (items: T[]) => void
  ) => {
    const path = `users/${safeUid}/${sub}`;
    const q = query(collection(firestoreDb, 'users', safeUid, sub), where('uid', '==', safeUid));
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          if (!active || !auth.currentUser) return;
          cb(snap.docs.map((d) => parser(d.data() as Record<string, unknown>)));
        },
        (err) => {
          if (
            shouldIgnoreFirestoreError({
              isSubscribed: active,
              hasAuthUser: Boolean(auth.currentUser),
              isSigningOut: false,
              error: err,
            })
          ) {
            return;
          }
          handleFirestoreError(err, OperationType.LIST, path);
        }
      )
    );
  };

  watchSub('accounts', parseAccountDoc, handlers.onAccounts);
  watchSub('categories', parseCategoryDoc, handlers.onCategories);
  watchSub('transactions', parseTransactionDoc, handlers.onTransactions);
  watchSub('budgets', parseBudgetDoc, handlers.onBudgets);
  watchSub('recurringRules', parseRecurringRuleDoc, handlers.onRecurringRules);

  return () => {
    active = false;
    for (const unsub of unsubs) {
      try {
        unsub();
      } catch {
        // Ignore teardown errors
      }
    }
  };
}

export async function syncSaveTransaction(uid: string, tx: Transaction): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(tx.id);
  const path = `users/${safeUid}/transactions/${docId}`;
  try {
    await setDoc(
      doc(firestoreDb, 'users', safeUid, 'transactions', docId),
      buildTransactionPayload(safeUid, tx, serverTimestamp())
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteTransaction(uid: string, id: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(id);
  const path = `users/${safeUid}/transactions/${docId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', safeUid, 'transactions', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSaveAccount(uid: string, account: Account): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(account.id);
  const path = `users/${safeUid}/accounts/${docId}`;
  try {
    await setDoc(
      doc(firestoreDb, 'users', safeUid, 'accounts', docId),
      buildAccountPayload(safeUid, account, serverTimestamp())
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteAccount(uid: string, id: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(id);
  const path = `users/${safeUid}/accounts/${docId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', safeUid, 'accounts', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSaveCategory(uid: string, category: Category): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(category.id);
  const path = `users/${safeUid}/categories/${docId}`;
  try {
    await setDoc(
      doc(firestoreDb, 'users', safeUid, 'categories', docId),
      buildCategoryPayload(safeUid, category, serverTimestamp())
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteCategory(uid: string, id: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(id);
  const path = `users/${safeUid}/categories/${docId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', safeUid, 'categories', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSaveBudget(uid: string, budget: Budget): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(budget.id);
  const path = `users/${safeUid}/budgets/${docId}`;
  try {
    await setDoc(
      doc(firestoreDb, 'users', safeUid, 'budgets', docId),
      buildBudgetPayload(safeUid, budget, serverTimestamp())
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteBudget(uid: string, id: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(id);
  const path = `users/${safeUid}/budgets/${docId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', safeUid, 'budgets', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSaveRecurringRule(uid: string, rule: RecurringRule): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(rule.id);
  const path = `users/${safeUid}/recurringRules/${docId}`;
  try {
    await setDoc(
      doc(firestoreDb, 'users', safeUid, 'recurringRules', docId),
      buildRecurringRulePayload(safeUid, rule, serverTimestamp())
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteRecurringRule(uid: string, id: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const docId = sanitizeId(id);
  const path = `users/${safeUid}/recurringRules/${docId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', safeUid, 'recurringRules', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncBatchEntities(
  uid: string,
  params: {
    setAccounts?: Account[];
    deleteAccountIds?: string[];
    setCategories?: Category[];
    deleteCategoryIds?: string[];
    setTransactions?: Transaction[];
    deleteTransactionIds?: string[];
    setBudgets?: Budget[];
    deleteBudgetIds?: string[];
    setRecurringRules?: RecurringRule[];
    deleteRecurringRuleIds?: string[];
  }
): Promise<void> {
  const ops: BatchWriteOp[] = [];
  const ts = serverTimestamp();

  for (const a of params.setAccounts ?? []) {
    ops.push({ kind: 'set', subcollection: 'accounts', docId: a.id, data: buildAccountPayload(uid, a, ts) });
  }
  for (const id of params.deleteAccountIds ?? []) {
    ops.push({ kind: 'delete', subcollection: 'accounts', docId: id });
  }
  for (const c of params.setCategories ?? []) {
    ops.push({ kind: 'set', subcollection: 'categories', docId: c.id, data: buildCategoryPayload(uid, c, ts) });
  }
  for (const id of params.deleteCategoryIds ?? []) {
    ops.push({ kind: 'delete', subcollection: 'categories', docId: id });
  }
  for (const t of params.setTransactions ?? []) {
    ops.push({ kind: 'set', subcollection: 'transactions', docId: t.id, data: buildTransactionPayload(uid, t, ts) });
  }
  for (const id of params.deleteTransactionIds ?? []) {
    ops.push({ kind: 'delete', subcollection: 'transactions', docId: id });
  }
  for (const b of params.setBudgets ?? []) {
    ops.push({ kind: 'set', subcollection: 'budgets', docId: b.id, data: buildBudgetPayload(uid, b, ts) });
  }
  for (const id of params.deleteBudgetIds ?? []) {
    ops.push({ kind: 'delete', subcollection: 'budgets', docId: id });
  }
  for (const r of params.setRecurringRules ?? []) {
    ops.push({ kind: 'set', subcollection: 'recurringRules', docId: r.id, data: buildRecurringRulePayload(uid, r, ts) });
  }
  for (const id of params.deleteRecurringRuleIds ?? []) {
    ops.push({ kind: 'delete', subcollection: 'recurringRules', docId: id });
  }

  await commitBatchedOps(uid, ops);
}

export async function replaceAllCloudCollections(
  uid: string,
  nextData: {
    accounts: Account[];
    categories: Category[];
    transactions: Transaction[];
    budgets: Budget[];
    recurringRules: RecurringRule[];
    settings: AppSettings;
  },
  previousData: {
    accounts: Account[];
    categories: Category[];
    transactions: Transaction[];
    budgets: Budget[];
    recurringRules: RecurringRule[];
  }
): Promise<void> {
  const syncedAccounts = preserveCreatedAtForAccounts(nextData.accounts, previousData.accounts);
  const syncedTransactions = preserveCreatedAtForTransactions(
    nextData.transactions,
    previousData.transactions
  );

  const nextAccIds = new Set(syncedAccounts.map((x) => sanitizeId(x.id)));
  const nextCatIds = new Set(nextData.categories.map((x) => sanitizeId(x.id)));
  const nextTxIds = new Set(syncedTransactions.map((x) => sanitizeId(x.id)));
  const nextBudgetIds = new Set(nextData.budgets.map((x) => sanitizeId(x.id)));
  const nextRuleIds = new Set(nextData.recurringRules.map((x) => sanitizeId(x.id)));

  await syncBatchEntities(uid, {
    setAccounts: syncedAccounts,
    deleteAccountIds: previousData.accounts.map((x) => x.id).filter((id) => !nextAccIds.has(sanitizeId(id))),
    setCategories: nextData.categories,
    deleteCategoryIds: previousData.categories.map((x) => x.id).filter((id) => !nextCatIds.has(sanitizeId(id))),
    setTransactions: syncedTransactions,
    deleteTransactionIds: previousData.transactions.map((x) => x.id).filter((id) => !nextTxIds.has(sanitizeId(id))),
    setBudgets: nextData.budgets,
    deleteBudgetIds: previousData.budgets.map((x) => x.id).filter((id) => !nextBudgetIds.has(sanitizeId(id))),
    setRecurringRules: nextData.recurringRules,
    deleteRecurringRuleIds: previousData.recurringRules.map((x) => x.id).filter((id) => !nextRuleIds.has(sanitizeId(id))),
  });

  await updateUserProfileFields(uid, {
    currency: nextData.settings.currency,
    currencySymbol: nextData.settings.currencySymbol,
    monthStartDay: nextData.settings.monthStartDay,
    theme: nextData.settings.theme,
    onboardingCompleted: nextData.settings.onboardingCompleted,
    lastUsedAccountId: nextData.settings.lastUsedAccountId,
  });
}
