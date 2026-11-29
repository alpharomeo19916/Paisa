import { sanitizeId } from '../db/firestoreMappers';
import { Account, AccountType, Transaction } from '../types';

export function preserveCreatedAtForAccounts(
  nextAccounts: Account[],
  previousAccounts: Account[]
): Account[] {
  if (previousAccounts.length === 0) return nextAccounts;
  const prevById = new Map(previousAccounts.map((a) => [sanitizeId(a.id), a.createdAt]));
  return nextAccounts.map((acc) => {
    const existingCreatedAt = prevById.get(sanitizeId(acc.id));
    if (!existingCreatedAt || existingCreatedAt === acc.createdAt) {
      return acc;
    }
    return {
      ...acc,
      createdAt: existingCreatedAt,
    };
  });
}

export function preserveCreatedAtForTransactions(
  nextTransactions: Transaction[],
  previousTransactions: Transaction[]
): Transaction[] {
  if (previousTransactions.length === 0) return nextTransactions;
  const prevById = new Map(previousTransactions.map((t) => [sanitizeId(t.id), t.createdAt]));
  return nextTransactions.map((tx) => {
    const existingCreatedAt = prevById.get(sanitizeId(tx.id));
    if (!existingCreatedAt || existingCreatedAt === tx.createdAt) {
      return tx;
    }
    return {
      ...tx,
      createdAt: existingCreatedAt,
    };
  });
}

export function buildOnboardedAccounts(
  inputAccounts: Array<{ name: string; type: AccountType; openingBalance: number }>,
  existingAccounts: Account[],
  nowIso: string,
  generateId: () => string
): Account[] {
  const mapped: Account[] = inputAccounts.map((a, idx) => ({
    id: idx === 0 ? 'acc-bank' : idx === 1 ? 'acc-upi' : generateId(),
    name: a.name,
    type: a.type,
    openingBalance: a.openingBalance,
    archived: false,
    createdAt: nowIso,
  }));
  return preserveCreatedAtForAccounts(mapped, existingAccounts);
}
