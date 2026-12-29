import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../../lib/http-error.js";
import {
  confirmRequestSchema,
  extractRequestSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from "./expense.schema.js";
import { expenseService } from "./expense.service.js";
import { sarvamParseDocument } from "../../lib/sarvam.js";
import { getWorkspaceId } from "../../lib/workspace.js";

function parseOrThrow<T>(
  schema: {
    safeParse: (
      data: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false; error: { flatten: () => unknown } };
  },
  data: unknown,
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
        req.body,
      );
      const saved = await expenseService.confirmMany(
        getWorkspaceId(req),
        transactions,
        sourceText,
      );
      res.status(201).json({ expenses: saved });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = parseOrThrow(listExpensesQuerySchema, req.query);
      const expenses = await expenseService.list(getWorkspaceId(req), filters);
      res.status(200).json({ expenses });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const patch = parseOrThrow(updateExpenseSchema, req.body);
      const expense = await expenseService.update(
        getWorkspaceId(req),
        id,
        patch,
      );
      res.status(200).json({ expense });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      await expenseService.remove(getWorkspaceId(req), id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async scanReceipt(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new HttpError(
          400,
          "Receipt image or PDF is required (field: receipt)",
        );
      }

      const rawText = await sarvamParseDocument({
        fileBuffer: req.file.buffer,
        filename: req.file.originalname || "receipt.jpg",
        mimeType: req.file.mimetype || "image/jpeg",
      });

      const extraction = await expenseService.extract(rawText.slice(0, 4000));
      res.status(200).json({ rawText, ...extraction });
    } catch (err) {
      next(err);
    }
  },
};
