import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Groceries",
  "Transport",
  "Bills",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Rent",
  "Other",
] as const;

export const expenseCategorySchema = z.enum(EXPENSE_CATEGORIES);

export const extractedTransactionSchema = z.object({
  amount: z.coerce.number().positive().max(10_000_000),
  currency: z.literal("INR").default("INR"),
  category: expenseCategorySchema.default("Other"),
  description: z.string().trim().min(1).max(160),
  // Must be YYYY-MM-DD
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  merchant: z.string().trim().max(80).nullable().optional(),
  paymentMethod: z
    .enum(["UPI", "Cash", "Card", "BankTransfer", "Unknown"])
    .default("Unknown"),
});

export const extractionResultSchema = z.object({
  transactions: z.array(extractedTransactionSchema),
  notes: z.string().max(300).optional(),
  needsClarification: z.boolean().default(false),
});

export type ExtractedTransaction = z.infer<typeof extractedTransactionSchema>;
export type ExtractionResult = z.infer<typeof extractionResultSchema>;