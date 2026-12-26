import { randomUUID } from "node:crypto";
import { HttpError } from "../../lib/http-error.js";
import { extractExpensesFromText } from "./expense.parser.js";
import type {
  ExtractedTransaction,
  ListExpensesQuery,
  UpdateExpenseInput,
} from "./expense.schema.js";

export type ExpenseRecord = ExtractedTransaction & {
  id: string;
  sourceText?: string;
  createdAt: string;
  updatedAt: string;
};

// Temporary in-memory store (replaced by Prisma in Phase 4)
const expensesStore = new Map<string, ExpenseRecord>();

export const expenseService = {
  async extract(text: string) {
    return extractExpensesFromText(text);
  },

  confirmMany(transactions: ExtractedTransaction[], sourceText?: string) {
    const now = new Date().toISOString();
    const created: ExpenseRecord[] = transactions.map((tx) => {
      const record: ExpenseRecord = {
        ...tx,
        id: randomUUID(),
        sourceText,
        createdAt: now,
        updatedAt: now,
      };
      expensesStore.set(record.id, record);
      return record;
    });
    return created;
  },

  list(filters: ListExpensesQuery) {
    const search = filters.search?.toLowerCase();

    return Array.from(expensesStore.values())
      .filter((item) => {
        if (filters.category && item.category !== filters.category)
          return false;
        if (filters.from && item.transactionDate < filters.from) return false;
        if (filters.to && item.transactionDate > filters.to) return false;
        if (
          search &&
          !item.description.toLowerCase().includes(search) &&
          !(item.merchant?.toLowerCase().includes(search) ?? false)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  },

  update(id: string, patch: UpdateExpenseInput) {
    const existing = expensesStore.get(id);
    if (!existing) {
      throw new HttpError(404, "Expense not found");
    }

    const updated: ExpenseRecord = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    expensesStore.set(id, updated);
    return updated;
  },

  remove(id: string) {
    if (!expensesStore.delete(id)) {
      throw new HttpError(404, "Expense not found");
    }
  },
};
