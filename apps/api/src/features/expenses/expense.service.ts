import { Prisma, type Expense } from "@prisma/client";
import { HttpError } from "../../lib/http-error.js";
import { prisma } from "../../lib/prisma.js";
import { extractExpensesFromText } from "./expense.parser.js";
import type {
  ExtractedTransaction,
  ListExpensesQuery,
  UpdateExpenseInput,
} from "./expense.schema.js";

function toDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function serializeExpense(row: Expense) {
  return {
    id: row.id,
    amount: row.amount.toFixed(2),
    currency: row.currency,
    category: row.category,
    description: row.description,
    merchant: row.merchant,
    paymentMethod: row.paymentMethod,
    transactionDate: row.transactionDate.toISOString().slice(0, 10),
    sourceText: row.sourceText,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const expenseService = {
  async extract(text: string) {
    return extractExpensesFromText(text);
  },

  async confirmMany(
    workspaceId: string,
    transactions: ExtractedTransaction[],
    sourceText?: string,
  ) {
    const saved = await prisma.$transaction(
      transactions.map((tx) =>
        prisma.expense.create({
          data: {
            workspaceId,
            amount: new Prisma.Decimal(tx.amount.toFixed(2)),
            currency: tx.currency,
            category: tx.category,
            description: tx.description,
            merchant: tx.merchant ?? null,
            paymentMethod: tx.paymentMethod,
            transactionDate: toDateOnly(tx.transactionDate),
            sourceText: sourceText ?? null,
          },
        }),
      ),
    );
    return saved.map(serializeExpense);
  },

  async list(workspaceId: string, filters: ListExpensesQuery) {
    const where: Prisma.ExpenseWhereInput = { workspaceId };

    if (filters.category) where.category = filters.category;

    if (filters.from || filters.to) {
      where.transactionDate = {
        ...(filters.from ? { gte: toDateOnly(filters.from) } : {}),
        ...(filters.to ? { lte: toDateOnly(filters.to) } : {}),
      };
    }

    if (filters.search) {
      where.OR = [
        { description: { contains: filters.search, mode: "insensitive" } },
        { merchant: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    const rows = await prisma.expense.findMany({
      where,
      orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
    });

    return rows.map(serializeExpense);
  },

  async update(workspaceId: string, id: string, patch: UpdateExpenseInput) {
    const existing = await prisma.expense.findFirst({
      where: { id, workspaceId },
    });
    if (!existing) {
      throw new HttpError(404, "Expense not found");
    }

    const data: Prisma.ExpenseUpdateInput = {
      ...(patch.amount !== undefined
        ? { amount: new Prisma.Decimal(patch.amount.toFixed(2)) }
        : {}),
      ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description }
        : {}),
      ...(patch.merchant !== undefined ? { merchant: patch.merchant } : {}),
      ...(patch.paymentMethod !== undefined
        ? { paymentMethod: patch.paymentMethod }
        : {}),
      ...(patch.transactionDate !== undefined
        ? { transactionDate: toDateOnly(patch.transactionDate) }
        : {}),
    };

    const row = await prisma.expense.update({ where: { id }, data });
    return serializeExpense(row);
  },

  async remove(workspaceId: string, id: string) {
    const deleted = await prisma.expense.deleteMany({
      where: { id, workspaceId },
    });
    if (deleted.count === 0) {
      throw new HttpError(404, "Expense not found");
    }
  },
};
