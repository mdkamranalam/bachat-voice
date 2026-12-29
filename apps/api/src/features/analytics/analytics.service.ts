import { prisma } from "../../lib/prisma.js";
import { getTodayIST } from "../expenses/expense.parser.js";

export type AnalyticsPeriod = "today" | "week" | "month";

function toDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function addDays(dateStr: string, delta: number): string {
  const d = toDateOnly(dateStr);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function getPeriodRange(period: AnalyticsPeriod): { from: string; to: string } {
  const today = getTodayIST();
  if (period === "today") return { from: today, to: today };
  if (period === "week") return { from: addDays(today, -6), to: today };
  // month: first day of current IST month to today
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

export const analyticsService = {
  async getSummary(workspaceId: string, period: AnalyticsPeriod) {
    const { from, to } = getPeriodRange(period);
    const where = {
      workspaceId,
      transactionDate: {
        gte: toDateOnly(from),
        lte: toDateOnly(to),
      },
    };

    const [totals, grouped] = await Promise.all([
      prisma.expense.aggregate({
        where,
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.expense.groupBy({
        by: ["category"],
        where,
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    const totalDecimal = totals._sum.amount ?? 0;
    const totalSpent = Number(totalDecimal.toString());

    const byCategory = grouped
      .map((row) => {
        const catTotal = Number((row._sum.amount ?? 0).toString());
        const percentage =
          totalSpent > 0 ? Math.round((catTotal / totalSpent) * 1000) / 10 : 0;
        return {
          category: row.category,
          total: catTotal.toFixed(2),
          count: row._count._all,
          percentage,
        };
      })
      .sort((a, b) => Number(b.total) - Number(a.total));

    return {
      period,
      from,
      to,
      currency: "INR",
      totalSpent: totalSpent.toFixed(2),
      transactionCount: totals._count._all,
      topCategory: byCategory[0] ?? null,
      byCategory,
    };
  },

  async getDaily(workspaceId: string, days: number) {
    const today = getTodayIST();
    const from = addDays(today, -(days - 1));

    const grouped = await prisma.expense.groupBy({
      by: ["transactionDate"],
      where: {
        workspaceId,
        transactionDate: {
          gte: toDateOnly(from),
          lte: toDateOnly(today),
        },
      },
      _sum: { amount: true },
      _count: { _all: true },
    });

    const map = new Map<string, { total: string; count: number }>();
    for (const row of grouped) {
      const key = row.transactionDate.toISOString().slice(0, 10);
      map.set(key, {
        total: Number((row._sum.amount ?? 0).toString()).toFixed(2),
        count: row._count._all,
      });
    }

    const series = [];
    for (let i = 0; i < days; i++) {
      const date = addDays(from, i);
      const entry = map.get(date);
      series.push({
        date,
        total: entry?.total ?? "0.00",
        count: entry?.count ?? 0,
      });
    }

    return { days, from, to: today, currency: "INR", series };
  },
};
