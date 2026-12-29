import { Prisma, type ExpenseCategory } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { analyticsService } from "../analytics/analytics.service.js";
import { getTodayIST } from "../expenses/expense.parser.js";

export type BudgetStatus = "ok" | "warning" | "exceeded";

function getStatus(pct: number): BudgetStatus {
  if (pct >= 100) return "exceeded";
  if (pct >= 80) return "warning";
  return "ok";
}

export const budgetService = {
  async getForMonth(workspaceId: string, month = getTodayIST().slice(0, 7)) {
    const [budgets, summary] = await Promise.all([
      prisma.budget.findMany({ where: { workspaceId, month } }),
      analyticsService.getSummary(workspaceId, "month"),
    ]);

    const spentByCategory = new Map(
      summary.byCategory.map((c) => [c.category, Number(c.total)]),
    );
    const totalSpent = Number(summary.totalSpent);

    return {
      month,
      budgets: budgets.map((b) => {
        const limit = Number(b.limitAmt.toString());
        const spent = b.category
          ? (spentByCategory.get(b.category) ?? 0)
          : totalSpent;
        const remaining = limit - spent;
        const percentUsed =
          limit > 0 ? Math.round((spent / limit) * 1000) / 10 : 0;

        return {
          id: b.id,
          month: b.month,
          category: b.category,
          limitAmt: limit.toFixed(2),
          spent: spent.toFixed(2),
          remaining: remaining.toFixed(2),
          percentUsed,
          status: getStatus(percentUsed),
        };
      }),
    };
  },

  async upsert(
    workspaceId: string,
    input: {
      month: string;
      category: ExpenseCategory | null;
      limitAmt: number;
    },
  ) {
    const existing = await prisma.budget.findFirst({
      where: { workspaceId, month: input.month, category: input.category },
    });

    const data = {
      workspaceId,
      month: input.month,
      category: input.category,
      limitAmt: new Prisma.Decimal(input.limitAmt.toFixed(2)),
    };

    const row = existing
      ? await prisma.budget.update({ where: { id: existing.id }, data })
      : await prisma.budget.create({ data });

    return {
      id: row.id,
      month: row.month,
      category: row.category,
      limitAmt: row.limitAmt.toFixed(2),
    };
  },
};
