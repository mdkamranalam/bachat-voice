import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { getWorkspaceId } from "../../lib/workspace.js";
import { expenseCategorySchema } from "../expenses/expense.schema.js";
import { getTodayIST } from "../expenses/expense.parser.js";
import { budgetService } from "./budget.service.js";

const upsertBudgetSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .default(() => getTodayIST().slice(0, 7)),
  category: expenseCategorySchema.nullable().default(null),
  limitAmt: z.coerce.number().positive().max(100_000_000),
});

export const budgetRouter = Router();

budgetRouter.get("/", async (req, res, next) => {
  try {
    const month =
      typeof req.query.month === "string" &&
      /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : undefined;
    res.json(await budgetService.getForMonth(getWorkspaceId(req), month));
  } catch (err) {
    next(err);
  }
});

budgetRouter.put("/", async (req, res, next) => {
  try {
    const parsed = upsertBudgetSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(
        400,
        "Invalid budget payload",
        parsed.error.flatten(),
      );
    }
    const budget = await budgetService.upsert(getWorkspaceId(req), parsed.data);
    res.status(200).json({ budget });
  } catch (err) {
    next(err);
  }
});
