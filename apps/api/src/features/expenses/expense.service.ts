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

  async confirmMany(transactions: ExtractedTransaction[], sourceText?: string) {
    const saved = await prisma.$transaction(
      transactions.map((tx) =>
        prisma.expense.create({
          data: {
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

  async list(filters: ListExpensesQuery) {
    const where: Prisma.ExpenseWhereInput = {};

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

  async update(id: string, patch: UpdateExpenseInput) {
    try {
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
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        throw new HttpError(404, "Expense not found");
      }
      throw err;
    }
  },

  async remove(id: string) {
    try {
      await prisma.expense.delete({ where: { id } });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        throw new HttpError(404, "Expense not found");
      }
      throw err;
    }
  },
};
