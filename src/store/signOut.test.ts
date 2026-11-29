import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSignOut = vi.fn<() => Promise<void>>();
const mockDbTransaction = vi.fn(async (...args: unknown[]) => {
  const cb = args[args.length - 1] as () => Promise<void>;
  return cb();
});

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(() => () => {}),
  signInWithPopup: vi.fn(),
  signOut: () => mockSignOut(),
  updateProfile: vi.fn(),
  getAuth: vi.fn(() => ({ currentUser: null })),
  GoogleAuthProvider: vi.fn(() => ({ setCustomParameters: vi.fn() })),
}));

vi.mock('../lib/firebase', () => ({
  auth: { currentUser: null },
  firestoreDb: {},
  googleProvider: {},
  testConnection: vi.fn(async () => {}),
  handleFirestoreError: vi.fn(),
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
}));

vi.mock('../db/database', () => ({
  db: {
    transaction: (...args: unknown[]) => mockDbTransaction(...args),
    accounts: { clear: vi.fn(async () => {}), bulkPut: vi.fn(async () => {}) },
    categories: { clear: vi.fn(async () => {}), bulkPut: vi.fn(async () => {}) },
    transactions: { clear: vi.fn(async () => {}), bulkPut: vi.fn(async () => {}) },
    budgets: { clear: vi.fn(async () => {}), bulkPut: vi.fn(async () => {}) },
    recurringRules: { clear: vi.fn(async () => {}), bulkPut: vi.fn(async () => {}) },
    settings: { put: vi.fn(async () => {}) },
  },
}));

describe('useBudgetStore.signOutUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignOut.mockResolvedValue(undefined);
  });

  it('clears user, guestMode, fatalError, and restores clean state on logout', async () => {
    const { useBudgetStore } = await import('./useBudgetStore');
    useBudgetStore.setState({
      authReady: true,
      user: {
        uid: 'user-1',
        displayName: 'Test User',
        email: 'test@example.com',
      },
      guestMode: true,
      fatalError: new Error('Stale sync error'),
      authError: 'Old auth error',
      syncStatus: 'error',
      lastSyncedAt: '2026-01-01T00:00:00.000Z',
    });

    await useBudgetStore.getState().signOutUser();

    const state = useBudgetStore.getState();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(state.user).toBeNull();
    expect(state.guestMode).toBe(false);
    expect(state.fatalError).toBeNull();
    expect(state.authError).toBeNull();
    expect(state.syncStatus).toBe('idle');
    expect(state.lastSyncedAt).toBeNull();
    expect(state.transactions).toEqual([]);
  });

  it('completes logout cleanly even if Firebase signOut or Dexie cache reset rejects', async () => {
    mockSignOut.mockRejectedValueOnce(new Error('Network offline'));
    mockDbTransaction.mockRejectedValueOnce(new Error('IndexedDB locked'));

    const { useBudgetStore } = await import('./useBudgetStore');
    useBudgetStore.setState({
      authReady: true,
      user: {
        uid: 'user-2',
        displayName: 'Test User 2',
        email: 'test2@example.com',
      },
      fatalError: new Error('Prior error'),
    });

    await expect(useBudgetStore.getState().signOutUser()).resolves.toBeUndefined();

    const state = useBudgetStore.getState();
    expect(state.user).toBeNull();
    expect(state.fatalError).toBeNull();
    expect(state.syncStatus).toBe('idle');
  });
});
