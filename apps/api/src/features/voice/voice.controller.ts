import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../../lib/http-error.js";
import { analyticsService } from "../analytics/analytics.service.js";
import { sarvamTextToSpeech, sarvamTranscribeAudio } from "../../lib/sarvam.js";

const LANGUAGE_MAP: Record<string, string | undefined> = {
  hi: "hi-IN",
  hinglish: undefined,
  en: "en-IN",
};

const speakSummarySchema = z.object({
  period: z.enum(["today", "week", "month"]).default("month"),
  language: z.enum(["hi", "hinglish", "en"]).default("hinglish"),
});

function buildSummaryText(
  summary: Awaited<ReturnType<typeof analyticsService.getSummary>>,
  language: "hi" | "hinglish" | "en",
): string {
  const total = Math.round(Number(summary.totalSpent));
  const periodLabel =
    summary.period === "today"
      ? { en: "today", hi: "aaj", hinglish: "aaj" }
      : summary.period === "week"
        ? { en: "this week", hi: "is hafte", hinglish: "is hafte" }
        : { en: "this month", hi: "is mahine", hinglish: "is mahine" };

  if (summary.transactionCount === 0) {
    return language === "en"
      ? `You have no recorded expenses ${periodLabel.en}.`
      : `${periodLabel[language]} aapne abhi tak koi kharch record nahi kiya hai.`;
  }

  const top = summary.topCategory;
  const topAmt = top ? Math.round(Number(top.total)) : 0;

  if (language === "en") {
    return top
      ? `Your total spending ${periodLabel.en} is ${total} rupees across ${summary.transactionCount} transactions. ${top.category} is your highest category at ${topAmt} rupees.`
      : `Your total spending ${periodLabel.en} is ${total} rupees.`;
  }

  return top
    ? `${periodLabel[language]} aapka total kharch ${total} rupaye hai. Sabse zyada kharch ${top.category} par hua hai, ${topAmt} rupaye.`
    : `${periodLabel[language]} aapka total kharch ${total} rupaye hai.`;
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
      const summary = await analyticsService.getSummary(period);
      const text = buildSummaryText(summary, language);

      const audioBase64 = await sarvamTextToSpeech({
        text,
        languageCode: language === "en" ? "en-IN" : "hi-IN",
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
