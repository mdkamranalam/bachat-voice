import { Router } from "express";
import { Prisma, type SavingsGoal } from "@prisma/client";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { prisma } from "../../lib/prisma.js";
import { getWorkspaceId } from "../../lib/workspace.js";

const createGoalSchema = z.object({
  name: z.string().trim().min(1).max(80),
  targetAmt: z.coerce.number().positive().max(100_000_000),
  currentAmt: z.coerce.number().min(0).default(0),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});

const patchGoalSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  targetAmt: z.coerce.number().positive().max(100_000_000).optional(),
  currentAmt: z.coerce.number().min(0).optional(),
  addAmount: z.coerce.number().positive().optional(),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});

function serializeGoal(g: SavingsGoal) {
  const target = Number(g.targetAmt.toString());
  const current = Number(g.currentAmt.toString());
  const percent =
    target > 0 ? Math.min(100, Math.round((current / target) * 1000) / 10) : 0;

  return {
    id: g.id,
    name: g.name,
    targetAmt: target.toFixed(2),
    currentAmt: current.toFixed(2),
    percent,
    targetDate: g.targetDate ? g.targetDate.toISOString().slice(0, 10) : null,
    createdAt: g.createdAt.toISOString(),
  };
}

export const goalRouter = Router();

goalRouter.get("/", async (req, res, next) => {
  try {
    const rows = await prisma.savingsGoal.findMany({
      where: { workspaceId: getWorkspaceId(req) },
      orderBy: { createdAt: "desc" },
    });
    res.json({ goals: rows.map(serializeGoal) });
  } catch (err) {
    next(err);
  }
});

goalRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createGoalSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid goal payload", parsed.error.flatten());
    }
    const { name, targetAmt, currentAmt, targetDate } = parsed.data;
    const row = await prisma.savingsGoal.create({
      data: {
        workspaceId: getWorkspaceId(req),
        name,
        targetAmt: new Prisma.Decimal(targetAmt.toFixed(2)),
        currentAmt: new Prisma.Decimal(currentAmt.toFixed(2)),
        targetDate: targetDate ? new Date(`${targetDate}T00:00:00.000Z`) : null,
      },
    });
    res.status(201).json({ goal: serializeGoal(row) });
  } catch (err) {
    next(err);
  }
});

goalRouter.patch("/:id", async (req, res, next) => {
  try {
    const parsed = patchGoalSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid goal update", parsed.error.flatten());
    }
    const id = String(req.params.id);
    const existing = await prisma.savingsGoal.findFirst({
      where: { id, workspaceId: getWorkspaceId(req) },
    });
    if (!existing) throw new HttpError(404, "Goal not found");

    const { addAmount, currentAmt, targetAmt, name, targetDate } = parsed.data;
    const nextCurrent =
      addAmount !== undefined
        ? Number(existing.currentAmt.toString()) + addAmount
        : currentAmt;

    const row = await prisma.savingsGoal.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(targetAmt !== undefined
          ? { targetAmt: new Prisma.Decimal(targetAmt.toFixed(2)) }
          : {}),
        ...(nextCurrent !== undefined
          ? { currentAmt: new Prisma.Decimal(nextCurrent.toFixed(2)) }
          : {}),
        ...(targetDate !== undefined
          ? {
              targetDate: targetDate
                ? new Date(`${targetDate}T00:00:00.000Z`)
                : null,
            }
          : {}),
      },
    });
    res.json({ goal: serializeGoal(row) });
  } catch (err) {
    next(err);
  }
});

goalRouter.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await prisma.savingsGoal.deleteMany({
      where: { id: String(req.params.id), workspaceId: getWorkspaceId(req) },
    });
    if (deleted.count === 0) {
      next(new HttpError(404, "Goal not found"));
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
