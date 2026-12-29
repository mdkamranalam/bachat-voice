import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { env } from "./config/env.js";
import { expenseRouter } from "./features/expenses/expense.routes.js";
import { analyticsRouter } from "./features/analytics/analytics.routes.js";
import { voiceRouter } from "./features/voice/voice.routes.js";
import { budgetRouter } from "./features/budgets/budget.routes.js";
import { goalRouter } from "./features/goals/goal.routes.js";
import { assistantRouter } from "./features/assistant/assistant.routes.js";
import { HttpError } from "./lib/http-error.js";

export const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    allowedHeaders: ["Content-Type", "x-workspace-id"],
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/expenses", expenseRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/voice", voiceRouter);
app.use("/api/budgets", budgetRouter);
app.use("/api/goals", goalRouter);
app.use("/api/assistant", assistantRouter);

// 404 handler for unknown routes
app.use((_req, _res, next) => {
  next(new HttpError(404, "Route not found"));
});

// Centralized error handler (must have 4 args)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});
