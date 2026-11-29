import { describe, expect, it } from 'vitest';
import { buildSignedOutCacheState, shouldIgnoreFirestoreError } from './authSession';

describe('authSession helpers', () => {
  it('ignores Firestore errors when unsubscribed, signing out, or signed out', () => {
    expect(
      shouldIgnoreFirestoreError({
        isSubscribed: false,
        hasAuthUser: true,
        isSigningOut: false,
      })
    ).toBe(true);
    expect(
      shouldIgnoreFirestoreError({
        isSubscribed: true,
        hasAuthUser: false,
        isSigningOut: false,
      })
    ).toBe(true);
    expect(
      shouldIgnoreFirestoreError({
        isSubscribed: true,
        hasAuthUser: true,
        isSigningOut: true,
      })
    ).toBe(true);
  });

  it('surfaces Firestore errors when actively subscribed and signed in', () => {
    expect(
      shouldIgnoreFirestoreError({
        isSubscribed: true,
        hasAuthUser: true,
        isSigningOut: false,
        error: new Error('Missing or insufficient permissions.'),
      })
    ).toBe(false);
  });

  it('builds clean signed-out cache state preserving theme', () => {
    const darkState = buildSignedOutCacheState('dark');
    expect(darkState.settings.theme).toBe('dark');
    expect(darkState.settings.onboardingCompleted).toBe(false);
    expect(darkState.transactions).toEqual([]);
    expect(darkState.budgets).toEqual([]);
    expect(darkState.recurringRules).toEqual([]);
    expect(darkState.accounts.length).toBeGreaterThanOrEqual(3);
    expect(darkState.categories.length).toBeGreaterThanOrEqual(14);
    expect(darkState.settings.lastUsedAccountId).toBe(darkState.accounts[0].id);
  });
});
