import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOnboardedAccounts,
  preserveCreatedAtForAccounts,
  preserveCreatedAtForTransactions,
} from './cloudSyncHelpers';
import type { Account, Transaction } from '../types';

test('buildOnboardedAccounts preserves existing createdAt for reused default account IDs', () => {
  const t1 = '2026-01-01T00:00:00.000Z';
  const t2 = '2026-02-02T12:34:56.789Z';
  const existing: Account[] = [
    { id: 'acc-bank', name: 'Primary Bank', type: 'bank', openingBalance: 0, createdAt: t1 },
    { id: 'acc-upi', name: 'UPI Wallet', type: 'upi', openingBalance: 0, createdAt: t1 },
    { id: 'acc-cash', name: 'Cash', type: 'cash', openingBalance: 0, createdAt: t1 },
  ];

  let counter = 0;
  const result = buildOnboardedAccounts(
    [
      { name: 'HDFC Salary', type: 'bank', openingBalance: 250000 },
      { name: 'GPay UPI', type: 'upi', openingBalance: 50000 },
      { name: 'Emergency Cash', type: 'cash', openingBalance: 10000 },
    ],
    existing,
    t2,
    () => `custom-${++counter}`
  );

  assert.equal(result[0].id, 'acc-bank');
  assert.equal(result[0].createdAt, t1);
  assert.equal(result[0].archived, false);

  assert.equal(result[1].id, 'acc-upi');
  assert.equal(result[1].createdAt, t1);

  assert.equal(result[2].id, 'custom-1');
  assert.equal(result[2].createdAt, t2);
});

test('preserveCreatedAtForAccounts preserves createdAt when resetting or restoring matching IDs', () => {
  const prev: Account[] = [
    { id: 'acc-bank', name: 'Old Bank', type: 'bank', openingBalance: 100, createdAt: '2026-01-01T00:00:00.000Z' },
  ];
  const next: Account[] = [
    { id: 'acc-bank', name: 'Primary Bank', type: 'bank', openingBalance: 0, createdAt: '2026-05-05T00:00:00.000Z' },
    { id: 'acc-new', name: 'New Card', type: 'credit_card', openingBalance: -500, createdAt: '2026-05-05T00:00:00.000Z' },
  ];

  const preserved = preserveCreatedAtForAccounts(next, prev);
  assert.equal(preserved[0].createdAt, '2026-01-01T00:00:00.000Z');
  assert.equal(preserved[1].createdAt, '2026-05-05T00:00:00.000Z');
});

test('preserveCreatedAtForTransactions keeps existing createdAt on matching sanitized transaction IDs', () => {
  const prev: Transaction[] = [
    {
      id: 'tx-1',
      type: 'expense',
      amount: 1000,
      accountId: 'acc-bank',
      date: '2026-03-01',
      note: 'Tea',
      createdAt: '2026-03-01T08:00:00.000Z',
      updatedAt: '2026-03-01T08:00:00.000Z',
    },
  ];
  const next: Transaction[] = [
    {
      id: 'tx-1',
      type: 'expense',
      amount: 1500,
      accountId: 'acc-bank',
      date: '2026-03-01',
      note: 'Coffee',
      createdAt: '2026-04-01T09:00:00.000Z',
      updatedAt: '2026-04-01T09:00:00.000Z',
    },
  ];

  const preserved = preserveCreatedAtForTransactions(next, prev);
  assert.equal(preserved[0].createdAt, '2026-03-01T08:00:00.000Z');
  assert.equal(preserved[0].amount, 1500);
});
