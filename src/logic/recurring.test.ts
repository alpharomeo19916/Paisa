import { describe, expect, it } from 'vitest';
import { advanceRecurringDate, generateMissedOccurrences } from './recurring';
import { RecurringRule, Transaction } from '../types';

describe('Recurring rule date advancement & catch-up', () => {
  it('handles 31st anchor day across shorter months and returns to 31st afterwards', () => {
    const d1 = advanceRecurringDate('2026-01-31', 'monthly', 31);
    expect(d1).toBe('2026-02-28');
    const d2 = advanceRecurringDate(d1, 'monthly', 31);
    expect(d2).toBe('2026-03-31');
    const d3 = advanceRecurringDate(d2, 'monthly', 31);
    expect(d3).toBe('2026-04-30');
    const d4 = advanceRecurringDate(d3, 'monthly', 31);
    expect(d4).toBe('2026-05-31');
  });

  it('handles leap year February for 29th/31st anchor day', () => {
    expect(advanceRecurringDate('2024-01-31', 'monthly', 31)).toBe('2024-02-29');
    expect(advanceRecurringDate('2024-02-29', 'monthly', 31)).toBe('2024-03-31');
  });

  it('creates missed occurrences once and is idempotent on reload', () => {
    const rule: RecurringRule = {
      id: 'rule-rent',
      template: {
        type: 'expense',
        amount: 1800000, // ₹18,000
        accountId: 'bank-1',
        categoryId: 'rent',
        note: 'Apartment Rent',
      },
      frequency: 'monthly',
      anchorDay: 31,
      nextDate: '2026-01-31',
      active: true,
    };

    let seq = 1;
    const firstPass = generateMissedOccurrences(
      [rule],
      [],
      '2026-04-15',
      () => `tx-${seq++}`,
      '2026-04-15T10:00:00Z'
    );

    expect(firstPass.newTransactions.map((t) => t.date)).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
    ]);
    expect(firstPass.updatedRules[0].nextDate).toBe('2026-04-30');

    // Reloading on the same day with updated rules & existing transactions produces zero duplicates
    const secondPass = generateMissedOccurrences(
      firstPass.updatedRules,
      firstPass.newTransactions,
      '2026-04-15',
      () => `tx-${seq++}`,
      '2026-04-15T10:05:00Z'
    );
    expect(secondPass.newTransactions).toHaveLength(0);
    expect(secondPass.updatedRules).toHaveLength(0);

    // Even if an existing transaction already shares recurringId + date, it will not duplicate
    const existingTx: Transaction[] = [...firstPass.newTransactions];
    const replayPass = generateMissedOccurrences(
      [rule],
      existingTx,
      '2026-04-15',
      () => `tx-${seq++}`,
      '2026-04-15T10:06:00Z'
    );
    expect(replayPass.newTransactions).toHaveLength(0);
  });
});
