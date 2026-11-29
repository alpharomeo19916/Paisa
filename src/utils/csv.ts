import { Account, Category, Transaction } from '../types';
import { paiseToRupeeInput } from './money';

function escapeCsvField(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[]
): string {
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const headers = [
    'Date',
    'Type',
    'Category',
    'Account',
    'To Account',
    'Amount (INR)',
    'Note',
  ];

  const rows = [...transactions]
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)))
    .map((tx) => {
      const accountName = accountMap.get(tx.accountId) ?? 'Unknown account';
      const toAccountName = tx.toAccountId ? (accountMap.get(tx.toAccountId) ?? 'Unknown account') : '';
      const categoryName =
        tx.type === 'transfer'
          ? 'Transfer'
          : (tx.categoryId ? (categoryMap.get(tx.categoryId) ?? 'Uncategorized') : 'Uncategorized');

      return [
        tx.date,
        tx.type,
        categoryName,
        accountName,
        toAccountName,
        paiseToRupeeInput(tx.amount),
        tx.note,
      ]
        .map(escapeCsvField)
        .join(',');
    });

  return [headers.join(','), ...rows].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
