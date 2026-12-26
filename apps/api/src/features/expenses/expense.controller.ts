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

  confirm(req: Request, res: Response, next: NextFunction) {
    try {
      const { transactions, sourceText } = parseOrThrow(
        confirmRequestSchema,
        req.body
      );
      const saved = expenseService.confirmMany(transactions, sourceText);
      res.status(201).json({ expenses: saved });
    } catch (err) {
      next(err);
    }
  },

  list(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = parseOrThrow(listExpensesQuerySchema, req.query);
      const expenses = expenseService.list(filters);
      res.status(200).json({ expenses });
    } catch (err) {
      next(err);
    }
  },

  update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const patch = parseOrThrow(updateExpenseSchema, req.body);
      const expense = expenseService.update(id, patch);
      res.status(200).json({ expense });
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      expenseService.remove(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};