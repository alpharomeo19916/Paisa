import { z } from 'zod';
import { isValidLocalDate } from '../utils/date';
import { parseRupeesToPaise } from '../utils/money';

const localDateSchema = z
  .string()
  .refine((val) => isValidLocalDate(val), { message: 'Enter a valid date (YYYY-MM-DD)' });

export const transactionFormSchema = z
  .object({
    type: z.enum(['expense', 'income', 'transfer']),
    amountText: z.string().trim().min(1, 'Enter an amount'),
    accountId: z.string().min(1, 'Choose an account'),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    date: localDateSchema,
    note: z.string().max(120, 'Note must be 120 characters or less').optional().default(''),
  })
  .superRefine((val, ctx) => {
    const paise = parseRupeesToPaise(val.amountText);
    if (paise === null || paise <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amountText'],
        message: 'Amount must be greater than zero',
      });
    }
    if (val.type === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toAccountId'],
          message: 'Choose a destination account',
        });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toAccountId'],
          message: 'Source and destination accounts must differ',
        });
      }
    } else if (!val.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categoryId'],
        message: 'Choose a category',
      });
    }
  });

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

export const accountFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter an account name').max(40, 'Name is too long'),
    type: z.enum(['cash', 'bank', 'upi', 'credit_card']),
    openingBalanceText: z.string().trim().default('0'),
  })
  .superRefine((val, ctx) => {
    const text = val.openingBalanceText === '' ? '0' : val.openingBalanceText;
    const paise = parseRupeesToPaise(text);
    if (paise === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['openingBalanceText'],
        message: 'Enter a valid opening balance (e.g. 5000 or -1200)',
      });
    }
  });

export type AccountFormValues = z.infer<typeof accountFormSchema>;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter a category name').max(32, 'Name is too long'),
  kind: z.enum(['expense', 'income']),
  icon: z.string().min(1),
  colour: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Pick a valid colour'),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const budgetLimitSchema = z
  .object({
    limitText: z.string().trim().min(1, 'Enter a monthly limit'),
  })
  .superRefine((val, ctx) => {
    const paise = parseRupeesToPaise(val.limitText);
    if (paise === null || paise <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['limitText'],
        message: 'Limit must be greater than zero',
      });
    }
  });

export const recurringRuleFormSchema = z
  .object({
    type: z.enum(['expense', 'income', 'transfer']),
    amountText: z.string().trim().min(1, 'Enter an amount'),
    accountId: z.string().min(1, 'Choose an account'),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    note: z.string().max(120, 'Note must be 120 characters or less').optional().default(''),
    frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
    anchorDay: z.coerce.number().int().min(1, 'Day must be 1 to 31').max(31, 'Day must be 1 to 31'),
    nextDate: localDateSchema,
    active: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    const paise = parseRupeesToPaise(val.amountText);
    if (paise === null || paise <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amountText'],
        message: 'Amount must be greater than zero',
      });
    }
    if (val.type === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toAccountId'],
          message: 'Choose a destination account',
        });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toAccountId'],
          message: 'Source and destination accounts must differ',
        });
      }
    } else if (!val.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categoryId'],
        message: 'Choose a category',
      });
    }
  });

// Strict JSON Backup Payload Schema
const accountRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['cash', 'bank', 'upi', 'credit_card']),
  openingBalance: z.number().int(),
  archived: z.boolean().optional(),
  createdAt: z.string().min(1),
});

const categoryRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['income', 'expense']),
  icon: z.string().min(1),
  colour: z.string().min(1),
  archived: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

const transactionRecordSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(['income', 'expense', 'transfer']),
    amount: z.number().int().positive(),
    accountId: z.string().min(1),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    date: localDateSchema,
    note: z.string(),
    recurringId: z.string().optional(),
    isSample: z.boolean().optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .superRefine((tx, ctx) => {
    if (tx.type === 'transfer') {
      if (!tx.toAccountId || tx.toAccountId === tx.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Transfer transaction has invalid destination account',
        });
      }
    } else if (!tx.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Income/expense transaction is missing categoryId',
      });
    }
  });

const budgetRecordSchema = z.object({
  id: z.string().min(1),
  categoryId: z.string().min(1),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  limit: z.number().int().positive(),
});

const recurringRuleRecordSchema = z.object({
  id: z.string().min(1),
  template: z.object({
    type: z.enum(['income', 'expense', 'transfer']),
    amount: z.number().int().positive(),
    accountId: z.string().min(1),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    note: z.string(),
  }),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  anchorDay: z.number().int().min(1).max(31),
  nextDate: localDateSchema,
  active: z.boolean(),
});

const settingsRecordSchema = z.object({
  id: z.literal('app'),
  currency: z.string().min(1),
  currencySymbol: z.string().min(1),
  monthStartDay: z.number().int().min(1).max(31),
  theme: z.enum(['light', 'dark']),
  onboardingCompleted: z.boolean(),
  lastUsedAccountId: z.string().optional(),
});

export const backupPayloadSchema = z
  .object({
    version: z.number().int().min(1),
    exportedAt: z.string().min(1),
    accounts: z.array(accountRecordSchema).min(1, 'Backup must include at least one account'),
    categories: z.array(categoryRecordSchema).min(1, 'Backup must include at least one category'),
    transactions: z.array(transactionRecordSchema),
    budgets: z.array(budgetRecordSchema),
    recurringRules: z.array(recurringRuleRecordSchema),
    settings: settingsRecordSchema,
  })
  .superRefine((data, ctx) => {
    const accountIds = new Set(data.accounts.map((a) => a.id));
    const categoryIds = new Set(data.categories.map((c) => c.id));

    for (const tx of data.transactions) {
      if (!accountIds.has(tx.accountId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Transaction ${tx.id} references missing account ${tx.accountId}`,
        });
        return;
      }
      if (tx.toAccountId && !accountIds.has(tx.toAccountId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Transaction ${tx.id} references missing destination account ${tx.toAccountId}`,
        });
        return;
      }
      if (tx.categoryId && !categoryIds.has(tx.categoryId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Transaction ${tx.id} references missing category ${tx.categoryId}`,
        });
        return;
      }
    }

    for (const b of data.budgets) {
      if (!categoryIds.has(b.categoryId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Budget ${b.id} references missing category ${b.categoryId}`,
        });
        return;
      }
    }
  });

export function validateBackupJson(rawText: string):
  | { ok: true; data: z.infer<typeof backupPayloadSchema> }
  | { ok: false; error: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  const result = backupPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
    return {
      ok: false,
      error: `Invalid backup file (${path}${firstIssue?.message ?? 'structure mismatch'}).`,
    };
  }
  return { ok: true, data: result.data };
}
