import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { getWorkspaceId } from "../../lib/workspace.js";
import { analyticsService } from "../analytics/analytics.service.js";
import {
  APP_LANGUAGES,
  LANGUAGE_TO_BCP47,
  needsTranslation,
  type AppLanguage,
} from "../../config/languages.js";
import {
  sarvamTextToSpeech,
  sarvamTranscribeAudio,
  sarvamTranslate,
} from "../../lib/sarvam.js";

const LANGUAGE_MAP: Record<string, string | undefined> = {
  hi: "hi-IN",
  hinglish: undefined,
  en: "en-IN",
};

const speakSummarySchema = z.object({
  period: z.enum(["today", "week", "month"]).default("month"),
  language: z.enum(APP_LANGUAGES).default("hinglish"),
});

function buildSummaryText(
  summary: Awaited<ReturnType<typeof analyticsService.getSummary>>,
  language: AppLanguage,
): string {
  const total = Math.round(Number(summary.totalSpent));
  const isHindi = language === "hi" || language === "hinglish";
  const periodLabel =
    summary.period === "today"
      ? isHindi
        ? "aaj"
        : "today"
      : summary.period === "week"
        ? isHindi
          ? "is hafte"
          : "this week"
        : isHindi
          ? "is mahine"
          : "this month";

  if (summary.transactionCount === 0) {
    return isHindi
      ? `${periodLabel} aapne abhi tak koi kharch record nahi kiya hai.`
      : `You have no recorded expenses ${periodLabel}.`;
  }

  const top = summary.topCategory;
  const topAmt = top ? Math.round(Number(top.total)) : 0;

  if (isHindi) {
    return top
      ? `${periodLabel} aapka total kharch ${total} rupaye hai. Sabse zyada kharch ${top.category} par hua hai, ${topAmt} rupaye.`
      : `${periodLabel} aapka total kharch ${total} rupaye hai.`;
  }

  return top
    ? `Your total spending ${periodLabel} is ${total} rupees across ${summary.transactionCount} transactions. ${top.category} is your highest category at ${topAmt} rupees.`
    : `Your total spending ${periodLabel} is ${total} rupees.`;
}

export const voiceController = {
  async transcribe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new HttpError(400, "Audio file is required (field name: audio)");
      }

      const langKey =
        typeof req.body?.language === "string" ? req.body.language : "hinglish";

      const result = await sarvamTranscribeAudio({
        audioBuffer: req.file.buffer,
        filename: req.file.originalname || "recording.webm",
        mimeType: req.file.mimetype || "audio/webm",
        languageCode: LANGUAGE_MAP[langKey],
        mode: "codemix",
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async speakSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = speakSummarySchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        throw new HttpError(400, "Invalid request", parsed.error.flatten());
      }

      const { period, language } = parsed.data;
      const summary = await analyticsService.getSummary(
        getWorkspaceId(req),
        period,
      );
      const baseText = buildSummaryText(summary, language);
      const targetCode = LANGUAGE_TO_BCP47[language];

      const text = needsTranslation(language)
        ? await sarvamTranslate({
            input: baseText,
            sourceLanguageCode: "en-IN",
            targetLanguageCode: targetCode,
            mode: "code-mixed",
          })
        : baseText;

      const audioBase64 = await sarvamTextToSpeech({
        text,
        languageCode: targetCode,
        speaker: "kavya_hi_conversational",
      });

      res.status(200).json({
        text,
        audioBase64,
        mimeType: "audio/wav",
      });
    } catch (err) {
      next(err);
    }
  },
};
