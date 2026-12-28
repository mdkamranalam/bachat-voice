import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../../lib/http-error.js";
import { sarvamTranscribeAudio } from "../../lib/sarvam.js";

const LANGUAGE_MAP: Record<string, string | undefined> = {
  hi: "hi-IN",
  hinglish: undefined,
  en: "en-IN",
};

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
};
