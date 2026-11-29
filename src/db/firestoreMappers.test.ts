import { describe, expect, it } from 'vitest';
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
} from './firestoreMappers';
import { DEFAULT_SETTINGS } from './defaults';

describe('firestoreMappers schema synchronization', () => {
  const ts = '__SERVER_TS__';
  const uid = 'user_123';

  it('builds UserProfile create payload omitting undefined optional fields', () => {
    const payload = buildUserProfileCreatePayload(
      { uid, displayName: 'Aarav', email: 'aarav@example.com' },
      { ...DEFAULT_SETTINGS, lastUsedAccountId: undefined },
      ts
    );
    expect(payload.uid).toBe(uid);
    expect(payload.displayName).toBe('Aarav');
    expect('photoURL' in payload).toBe(false);
    expect('lastUsedAccountId' in payload).toBe(false);
    expect(payload.createdAt).toBe(ts);
    expect(payload.updatedAt).toBe(ts);
  });

  it('roundtrips Account, Category, Budget, Transaction, and RecurringRule cleanly', () => {
    const accPayload = buildAccountPayload(
      uid,
      { id: 'acc-1', name: 'HDFC Bank', type: 'bank', openingBalance: 123456, createdAt: '2026-01-01T00:00:00.000Z' },
      ts
    );
    expect(accPayload.archived).toBe(false);
    expect(parseAccountDoc(accPayload).openingBalance).toBe(123456);

    const catPayload = buildCategoryPayload(
      uid,
      { id: 'cat-1', name: 'Food', kind: 'expense', icon: 'utensils', colour: '#0D9488' },
      ts
    );
    expect(catPayload.archived).toBe(false);
    expect(catPayload.isDefault).toBe(false);
    expect(parseCategoryDoc(catPayload).colour).toBe('#0D9488');

    const txPayload = buildTransactionPayload(
      uid,
      {
        id: 'tx-1',
        type: 'expense',
        amount: 5000,
        accountId: 'acc-1',
        categoryId: 'cat-1',
        date: '2026-03-10',
        note: 'Lunch',
        createdAt: '2026-03-10T10:00:00.000Z',
        updatedAt: '2026-03-10T10:00:00.000Z',
      },
      ts
    );
    expect('toAccountId' in txPayload).toBe(false);
    expect('recurringId' in txPayload).toBe(false);
    expect(txPayload.isSample).toBe(false);
    expect(txPayload.serverUpdatedAt).toBe(ts);
    expect(parseTransactionDoc(txPayload).amount).toBe(5000);

    const budgetPayload = buildBudgetPayload(
      uid,
      { id: 'b-1', categoryId: 'cat-1', month: '2026-03', limit: 800000 },
      ts
    );
    expect(parseBudgetDoc(budgetPayload).limit).toBe(800000);

    const rulePayload = buildRecurringRulePayload(
      uid,
      {
        id: 'r-1',
        template: {
          type: 'transfer',
          amount: 100000,
          accountId: 'acc-1',
          toAccountId: 'acc-2',
          note: 'Savings transfer',
        },
        frequency: 'monthly',
        anchorDay: 5,
        nextDate: '2026-04-05',
        active: true,
      },
      ts
    );
    expect('templateCategoryId' in rulePayload).toBe(false);
    expect(rulePayload.templateToAccountId).toBe('acc-2');
    expect(parseRecurringRuleDoc(rulePayload).template.toAccountId).toBe('acc-2');
  });

  it('normalizes -0 openingBalance in buildAccountPayload and preserves createdAt across onboarding updates', async () => {
    const { buildOnboardedAccounts, preserveCreatedAtForAccounts } = await import(
      '../logic/cloudSyncHelpers'
    );

    const accPayload = buildAccountPayload(
      uid,
      { id: 'acc-1', name: 'Cash', type: 'cash', openingBalance: -0, createdAt: '2026-01-01T00:00:00.000Z' },
      ts
    );
    expect(Object.is(accPayload.openingBalance, -0)).toBe(false);
    expect(accPayload.openingBalance).toBe(0);

    const existing = [
      { id: 'acc-bank', name: 'Primary Bank', type: 'bank' as const, openingBalance: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'acc-upi', name: 'UPI Wallet', type: 'upi' as const, openingBalance: 0, createdAt: '2026-01-01T00:00:00.000Z' },
    ];
    const onboarded = buildOnboardedAccounts(
      [
        { name: 'ICICI', type: 'bank', openingBalance: 50000 },
        { name: 'PhonePe', type: 'upi', openingBalance: 10000 },
        { name: 'Cash', type: 'cash', openingBalance: 2000 },
      ],
      existing,
      '2026-02-01T00:00:00.000Z',
      () => 'acc-custom-1'
    );
    expect(onboarded[0].createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(onboarded[1].createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(onboarded[2].createdAt).toBe('2026-02-01T00:00:00.000Z');

    const reset = preserveCreatedAtForAccounts(
      [{ id: 'acc-bank', name: 'Primary Bank', type: 'bank', openingBalance: 0, createdAt: '2026-03-01T00:00:00.000Z' }],
      existing
    );
    expect(reset[0].createdAt).toBe('2026-01-01T00:00:00.000Z');
  });
});
