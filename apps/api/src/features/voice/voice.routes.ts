import { Router } from "express";
import multer from "multer";
import { voiceController } from "./voice.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

export const voiceRouter = Router();

voiceRouter.post(
  "/transcribe",
  upload.single("audio"),
  voiceController.transcribe,
);

voiceRouter.post("/speak-summary", voiceController.speakSummary);
