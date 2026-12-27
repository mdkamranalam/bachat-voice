import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../../lib/http-error.js";
import {
  confirmRequestSchema,
  extractRequestSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from "./expense.schema.js";
import { expenseService } from "./expense.service.js";

function parseOrThrow<T>(
  schema: { safeParse: (data: unknown) => { success: true; data: T } | { success: false; error: { flatten: () => unknown } } },
  data: unknown
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new HttpError(400, "Validation failed", parsed.error.flatten());
  }
  return parsed.data;
}

export const expenseController = {
  async extract(req: Request, res: Response, next: NextFunction) {
    try {
      const { text } = parseOrThrow(extractRequestSchema, req.body);
      const result = await expenseService.extract(text);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async confirm(req: Request, res: Response, next: NextFunction) {
    try {
      const { transactions, sourceText } = parseOrThrow(
        confirmRequestSchema,
        req.body
      );
      const saved = await expenseService.confirmMany(transactions, sourceText);
      res.status(201).json({ expenses: saved });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = parseOrThrow(listExpensesQuerySchema, req.query);
      const expenses = await expenseService.list(filters);
      res.status(200).json({ expenses });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const patch = parseOrThrow(updateExpenseSchema, req.body);
      const expense = await expenseService.update(id, patch);
      res.status(200).json({ expense });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      await expenseService.remove(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};