import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { getWorkspaceId } from "../../lib/workspace.js";
import { analyticsService } from "./analytics.service.js";

const summaryQuerySchema = z.object({
  period: z.enum(["today", "week", "month"]).default("month"),
});

const dailyQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(7),
});

export const analyticsController = {
  async summary(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = summaryQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new HttpError(400, "Invalid period", parsed.error.flatten());
      }
      const data = await analyticsService.getSummary(
        getWorkspaceId(req),
        parsed.data.period,
      );
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },

  async daily(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = dailyQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new HttpError(
          400,
          "Invalid days parameter",
          parsed.error.flatten(),
        );
      }
      const data = await analyticsService.getDaily(
        getWorkspaceId(req),
        parsed.data.days,
      );
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },
};
