import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { prisma } from "../../lib/prisma.js";
import { getWorkspaceId } from "../../lib/workspace.js";
import {
  sarvamChat,
  sarvamTextToSpeech,
  sarvamTranslate,
} from "../../lib/sarvam.js";
import { analyticsService } from "../analytics/analytics.service.js";
import { budgetService } from "../budgets/budget.service.js";
import {
  APP_LANGUAGES,
  LANGUAGE_TO_BCP47,
  needsTranslation,
} from "../../config/languages.js";

const askSchema = z.object({
  question: z.string().trim().min(2).max(500),
  language: z.enum(APP_LANGUAGES).default("hinglish"),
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
    const workspaceId = getWorkspaceId(req);
    const [week, month, budgets, goals] = await Promise.all([
      analyticsService.getSummary(workspaceId, "week"),
      analyticsService.getSummary(workspaceId, "month"),
      budgetService.getForMonth(workspaceId),
      prisma.savingsGoal.findMany({ where: { workspaceId } }),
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
      needsTranslation(language) || language === "en"
        ? "English"
        : language === "hi"
          ? "simple Hinglish or Hindi"
          : "friendly Hinglish";

    const rawAnswer = await sarvamChat({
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

    const targetCode = LANGUAGE_TO_BCP47[language];
    const answer = needsTranslation(language)
      ? await sarvamTranslate({
          input: rawAnswer,
          sourceLanguageCode: "en-IN",
          targetLanguageCode: targetCode,
          mode: "code-mixed",
        })
      : rawAnswer;

    const audioBase64 = speak
      ? await sarvamTextToSpeech({
          text: answer,
          languageCode: targetCode,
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
