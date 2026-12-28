import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { prisma } from "../../lib/prisma.js";
import { sarvamChat, sarvamTextToSpeech } from "../../lib/sarvam.js";
import { analyticsService } from "../analytics/analytics.service.js";
import { budgetService } from "../budgets/budget.service.js";

const askSchema = z.object({
  question: z.string().trim().min(2).max(500),
  language: z.enum(["hi", "hinglish", "en"]).default("hinglish"),
  speak: z.boolean().default(false),
});

export const assistantRouter = Router();

assistantRouter.post("/ask", async (req, res, next) => {
  try {
    const parsed = askSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid question", parsed.error.flatten());
    }

    const { question, language, speak } = parsed.data;
    const [week, month, budgets, goals] = await Promise.all([
      analyticsService.getSummary("week"),
      analyticsService.getSummary("month"),
      budgetService.getForMonth(),
      prisma.savingsGoal.findMany(),
    ]);

    const context = {
      week,
      month,
      budgets: budgets.budgets,
      savingsGoals: goals.map((g) => ({
        name: g.name,
        current: g.currentAmt.toFixed(2),
        target: g.targetAmt.toFixed(2),
      })),
    };

    const replyLang =
      language === "en"
        ? "English"
        : language === "hi"
          ? "simple Hinglish or Hindi"
          : "friendly Hinglish";

    const answer = await sarvamChat({
      messages: [
        {
          role: "system",
          content: `You are Bachat Voice, a helpful Indian personal finance coach.
Answer the user's question in 2-3 short sentences using ${replyLang}.
Use ONLY the numbers present in the VERIFIED_DATA JSON below. NEVER invent or estimate any rupee amount not in the data.
Give one practical money-saving tip when relevant.

VERIFIED_DATA:
${JSON.stringify(context)}`,
        },
        { role: "user", content: question },
      ],
      temperature: 0.2,
    });

    const audioBase64 = speak
      ? await sarvamTextToSpeech({
          text: answer,
          languageCode: language === "en" ? "en-IN" : "hi-IN",
          speaker: "kavya_hi_conversational",
        })
      : undefined;

    res.json({
      answer,
      ...(audioBase64 ? { audioBase64, mimeType: "audio/wav" } : {}),
    });
  } catch (err) {
    next(err);
  }
});
