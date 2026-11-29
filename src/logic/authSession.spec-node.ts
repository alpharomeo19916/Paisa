import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSignedOutCacheState, shouldIgnoreFirestoreError } from './authSession';

test('ignores Firestore errors during or after sign-out', () => {
  assert.equal(
    shouldIgnoreFirestoreError({
      isSubscribed: false,
      hasAuthUser: true,
      isSigningOut: false,
    }),
    true
  );
  assert.equal(
    shouldIgnoreFirestoreError({
      isSubscribed: true,
      hasAuthUser: false,
      isSigningOut: false,
    }),
    true
  );
  assert.equal(
    shouldIgnoreFirestoreError({
      isSubscribed: true,
      hasAuthUser: true,
      isSigningOut: true,
    }),
    true
  );
});

test('preserves theme in clean signed-out cache state', () => {
  const state = buildSignedOutCacheState('dark');
  assert.equal(state.settings.theme, 'dark');
  assert.equal(state.settings.onboardingCompleted, false);
  assert.equal(state.transactions.length, 0);
});
