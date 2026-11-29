import { RecurringFrequency, RecurringRule, Transaction } from '../types';
import {
  addDaysLocal,
  addMonthsToYearMonth,
  clampDay,
  formatLocalDate,
  parseLocalDate,
} from '../utils/date';

export function advanceRecurringDate(
  currentDate: string,
  frequency: RecurringFrequency,
  anchorDay: number
): string {
  const { year, month } = parseLocalDate(currentDate);

  switch (frequency) {
    case 'daily':
      return addDaysLocal(currentDate, 1);
    case 'weekly':
      return addDaysLocal(currentDate, 7);
    case 'monthly': {
      const next = addMonthsToYearMonth(year, month, 1);
      const day = clampDay(next.year, next.month, anchorDay);
      return formatLocalDate(next.year, next.month, day);
    }
    case 'yearly': {
      const nextYear = year + 1;
      const day = clampDay(nextYear, month, anchorDay);
      return formatLocalDate(nextYear, month, day);
    }
  }
}

export interface CatchUpResult {
  newTransactions: Transaction[];
  updatedRules: RecurringRule[];
}

/**
 * Generates each missed recurring occurrence up to todayYmd (inclusive) exactly once,
 * advancing nextDate forward. Idempotent across reloads via existingTransactions check.
 */
export function generateMissedOccurrences(
  rules: RecurringRule[],
  existingTransactions: Transaction[],
  todayYmd: string,
  createId: () => string = () => crypto.randomUUID(),
  nowIso: string = new Date().toISOString()
): CatchUpResult {
  const existingKeys = new Set<string>();
  for (const tx of existingTransactions) {
    if (tx.recurringId) {
      existingKeys.add(`${tx.recurringId}::${tx.date}`);
    }
  }

  const newTransactions: Transaction[] = [];
  const updatedRules: RecurringRule[] = [];

  for (const rule of rules) {
    if (!rule.active || rule.nextDate > todayYmd) {
      continue;
    }

    let cursor = rule.nextDate;
    let safetyCounter = 0;
    const MAX_CATCHUP_ITERATIONS = 400; // prevents infinite loop if corrupted date

    while (cursor <= todayYmd && safetyCounter < MAX_CATCHUP_ITERATIONS) {
      safetyCounter++;
      const dedupeKey = `${rule.id}::${cursor}`;
      if (!existingKeys.has(dedupeKey)) {
        existingKeys.add(dedupeKey);
        newTransactions.push({
          id: createId(),
          type: rule.template.type,
          amount: rule.template.amount,
          accountId: rule.template.accountId,
          toAccountId: rule.template.toAccountId,
          categoryId: rule.template.categoryId,
          date: cursor,
          note: rule.template.note,
          recurringId: rule.id,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      const nextCursor = advanceRecurringDate(cursor, rule.frequency, rule.anchorDay);
      if (nextCursor <= cursor) {
        break;
      }
      cursor = nextCursor;
    }

    if (cursor !== rule.nextDate) {
      updatedRules.push({
        ...rule,
        nextDate: cursor,
      });
    }
  }

  return { newTransactions, updatedRules };
}
