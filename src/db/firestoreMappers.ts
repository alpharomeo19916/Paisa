import {
  Account,
  AppSettings,
  Budget,
  Category,
  RecurringRule,
  Transaction,
  UserProfile,
} from '../types';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;
const VALID_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_MONTH_REGEX = /^\d{4}-\d{2}$/;

export function sanitizeId(id: string): string {
  const trimmed = id.trim();
  if (VALID_ID_REGEX.test(trimmed) && trimmed.length <= 128) {
    return trimmed;
  }
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || 'item';
}

export function truncateStr(val: string, maxLen: number): string {
  return val.slice(0, maxLen);
}

export function buildUserProfileCreatePayload(
  profile: UserProfile,
  settings: AppSettings,
  timestampPlaceholder: unknown
): Record<string, unknown> {
  const displayName = truncateStr(profile.displayName.trim() || 'Budget User', 80);
  const email = truncateStr(profile.email.trim(), 160);
  const payload: Record<string, unknown> = {
    uid: sanitizeId(profile.uid),
    displayName,
    email,
    currency: truncateStr(settings.currency || 'INR', 10),
    currencySymbol: truncateStr(settings.currencySymbol || '₹', 5),
    monthStartDay: Math.min(31, Math.max(1, Math.round(settings.monthStartDay || 1))),
    theme: settings.theme === 'dark' ? 'dark' : 'light',
    onboardingCompleted: Boolean(settings.onboardingCompleted),
    createdAt: timestampPlaceholder,
    updatedAt: timestampPlaceholder,
  };
  if (profile.photoURL && profile.photoURL.trim().length > 0) {
    payload.photoURL = truncateStr(profile.photoURL.trim(), 500);
  }
  if (settings.lastUsedAccountId && settings.lastUsedAccountId.trim().length > 0) {
    payload.lastUsedAccountId = truncateStr(settings.lastUsedAccountId.trim(), 128);
  }
  return payload;
}

export function buildAccountPayload(
  uid: string,
  account: Account,
  timestampPlaceholder: unknown
): Record<string, unknown> {
  return {
    id: sanitizeId(account.id),
    uid: sanitizeId(uid),
    name: truncateStr(account.name.trim() || 'Account', 60),
    type: account.type,
    openingBalance: Math.round(account.openingBalance) || 0,
    archived: Boolean(account.archived),
    createdAt: truncateStr(account.createdAt || new Date().toISOString(), 40),
    updatedAt: timestampPlaceholder,
  };
}

export function buildCategoryPayload(
  uid: string,
  category: Category,
  timestampPlaceholder: unknown
): Record<string, unknown> {
  const colour = VALID_HEX_REGEX.test(category.colour) ? category.colour : '#0D9488';
  return {
    id: sanitizeId(category.id),
    uid: sanitizeId(uid),
    name: truncateStr(category.name.trim() || 'Category', 48),
    kind: category.kind,
    icon: truncateStr(category.icon.trim() || 'ellipsis', 32),
    colour,
    archived: Boolean(category.archived),
    isDefault: Boolean(category.isDefault),
    updatedAt: timestampPlaceholder,
  };
}

export function buildTransactionPayload(
  uid: string,
  tx: Transaction,
  timestampPlaceholder: unknown
): Record<string, unknown> {
  const safeDate = VALID_DATE_REGEX.test(tx.date) ? tx.date : '2026-01-01';
  const payload: Record<string, unknown> = {
    id: sanitizeId(tx.id),
    uid: sanitizeId(uid),
    type: tx.type,
    amount: Math.max(1, Math.round(tx.amount)),
    accountId: sanitizeId(tx.accountId),
    date: safeDate,
    note: truncateStr(tx.note ?? '', 120),
    isSample: Boolean(tx.isSample),
    createdAt: truncateStr(tx.createdAt || new Date().toISOString(), 40),
    updatedAt: truncateStr(tx.updatedAt || new Date().toISOString(), 40),
    serverUpdatedAt: timestampPlaceholder,
  };
  if (tx.toAccountId && tx.toAccountId.trim().length > 0) {
    payload.toAccountId = sanitizeId(tx.toAccountId);
  }
  if (tx.categoryId && tx.categoryId.trim().length > 0) {
    payload.categoryId = sanitizeId(tx.categoryId);
  }
  if (tx.recurringId && tx.recurringId.trim().length > 0) {
    payload.recurringId = sanitizeId(tx.recurringId);
  }
  return payload;
}

export function buildBudgetPayload(
  uid: string,
  budget: Budget,
  timestampPlaceholder: unknown
): Record<string, unknown> {
  const safeMonth = VALID_MONTH_REGEX.test(budget.month) ? budget.month : '2026-01';
  return {
    id: sanitizeId(budget.id),
    uid: sanitizeId(uid),
    categoryId: sanitizeId(budget.categoryId),
    month: safeMonth,
    limit: Math.max(1, Math.round(budget.limit)),
    updatedAt: timestampPlaceholder,
  };
}

export function buildRecurringRulePayload(
  uid: string,
  rule: RecurringRule,
  timestampPlaceholder: unknown
): Record<string, unknown> {
  const safeNextDate = VALID_DATE_REGEX.test(rule.nextDate) ? rule.nextDate : '2026-01-01';
  const payload: Record<string, unknown> = {
    id: sanitizeId(rule.id),
    uid: sanitizeId(uid),
    templateType: rule.template.type,
    templateAmount: Math.max(1, Math.round(rule.template.amount)),
    templateAccountId: sanitizeId(rule.template.accountId),
    templateNote: truncateStr(rule.template.note ?? '', 120),
    frequency: rule.frequency,
    anchorDay: Math.min(31, Math.max(1, Math.round(rule.anchorDay))),
    nextDate: safeNextDate,
    active: Boolean(rule.active),
    updatedAt: timestampPlaceholder,
  };
  if (rule.template.toAccountId && rule.template.toAccountId.trim().length > 0) {
    payload.templateToAccountId = sanitizeId(rule.template.toAccountId);
  }
  if (rule.template.categoryId && rule.template.categoryId.trim().length > 0) {
    payload.templateCategoryId = sanitizeId(rule.template.categoryId);
  }
  return payload;
}

export function parseAccountDoc(data: Record<string, unknown>): Account {
  return {
    id: String(data.id),
    name: String(data.name),
    type: data.type as Account['type'],
    openingBalance: Number(data.openingBalance ?? 0),
    archived: Boolean(data.archived),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
  };
}

export function parseCategoryDoc(data: Record<string, unknown>): Category {
  return {
    id: String(data.id),
    name: String(data.name),
    kind: data.kind as Category['kind'],
    icon: String(data.icon),
    colour: String(data.colour),
    archived: Boolean(data.archived),
    isDefault: Boolean(data.isDefault),
  };
}

export function parseTransactionDoc(data: Record<string, unknown>): Transaction {
  const tx: Transaction = {
    id: String(data.id),
    type: data.type as Transaction['type'],
    amount: Number(data.amount ?? 0),
    accountId: String(data.accountId),
    date: String(data.date),
    note: String(data.note ?? ''),
    isSample: Boolean(data.isSample),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
  };
  if (typeof data.toAccountId === 'string' && data.toAccountId.length > 0) {
    tx.toAccountId = data.toAccountId;
  }
  if (typeof data.categoryId === 'string' && data.categoryId.length > 0) {
    tx.categoryId = data.categoryId;
  }
  if (typeof data.recurringId === 'string' && data.recurringId.length > 0) {
    tx.recurringId = data.recurringId;
  }
  return tx;
}

export function parseBudgetDoc(data: Record<string, unknown>): Budget {
  return {
    id: String(data.id),
    categoryId: String(data.categoryId),
    month: String(data.month),
    limit: Number(data.limit ?? 0),
  };
}

export function parseRecurringRuleDoc(data: Record<string, unknown>): RecurringRule {
  const template: RecurringRule['template'] = {
    type: data.templateType as RecurringRule['template']['type'],
    amount: Number(data.templateAmount ?? 0),
    accountId: String(data.templateAccountId),
    note: String(data.templateNote ?? ''),
  };
  if (typeof data.templateToAccountId === 'string' && data.templateToAccountId.length > 0) {
    template.toAccountId = data.templateToAccountId;
  }
  if (typeof data.templateCategoryId === 'string' && data.templateCategoryId.length > 0) {
    template.categoryId = data.templateCategoryId;
  }
  return {
    id: String(data.id),
    template,
    frequency: data.frequency as RecurringRule['frequency'],
    anchorDay: Number(data.anchorDay ?? 1),
    nextDate: String(data.nextDate),
    active: Boolean(data.active),
  };
}

export function parseUserSettingsFromProfile(
  data: Record<string, unknown>,
  fallback: AppSettings
): AppSettings {
  return {
    id: 'app',
    currency: typeof data.currency === 'string' ? data.currency : fallback.currency,
    currencySymbol:
      typeof data.currencySymbol === 'string' ? data.currencySymbol : fallback.currencySymbol,
    monthStartDay:
      typeof data.monthStartDay === 'number' ? data.monthStartDay : fallback.monthStartDay,
    theme: data.theme === 'dark' || data.theme === 'light' ? data.theme : fallback.theme,
    onboardingCompleted:
      typeof data.onboardingCompleted === 'boolean'
        ? data.onboardingCompleted
        : fallback.onboardingCompleted,
    lastUsedAccountId:
      typeof data.lastUsedAccountId === 'string' && data.lastUsedAccountId.length > 0
        ? data.lastUsedAccountId
        : fallback.lastUsedAccountId,
  };
}
