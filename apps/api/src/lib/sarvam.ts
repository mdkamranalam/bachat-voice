import { env } from "../config/env.js";

const SARVAM_BASE_URL = "https://api.sarvam.ai";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type ChatCompletionResponse = {
  choices?: Array<{
    finish_reason?: string | null;
    message?: { content?: string | null };
  }>;
};

export async function sarvamChat(options: {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: "low" | "medium" | "high" | null;
}): Promise<string> {
  const response = await fetch(`${SARVAM_BASE_URL}/v2/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": env.SARVAM_API_KEY,
    },
    body: JSON.stringify({
      model: "sarvam-105b",
      messages: options.messages,
      temperature: options.temperature ?? 0.1,
      max_tokens: options.maxTokens ?? 4096,
      reasoning_effort: options.reasoningEffort ?? null,
      stream: false,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Sarvam Chat API error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const choice = data.choices?.[0];
  const content = choice?.message?.content;

  if (!content) {
    throw new Error(
      `Sarvam Chat API returned empty content (finish_reason: ${choice?.finish_reason ?? "unknown"})`,
    );
  }

  return content;
}

export async function sarvamTextToSpeech(options: {
  text: string;
  languageCode?: string;
  speaker?: string;
  pace?: number;
}): Promise<string> {
  const response = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": env.SARVAM_API_KEY,
    },
    body: JSON.stringify({
      text: options.text.slice(0, 2500),
      model: "bulbul:v4-flash",
      language_code: options.languageCode ?? "hi-IN",
      speaker: options.speaker ?? "kavya_hi_conversational",
      pace: options.pace ?? 1.0,
      speech_sample_rate: 22050,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Sarvam TTS error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as { audios?: string[] };
  const audioBase64 = data.audios?.[0];

  if (!audioBase64) {
    throw new Error("Sarvam TTS returned no audio");
  }

  return audioBase64;
}

export async function sarvamTranscribeAudio(options: {
  audioBuffer: Buffer;
  filename: string;
  mimeType: string;
  languageCode?: string;
  mode?: "transcribe" | "translate" | "verbatim" | "translit" | "codemix";
}): Promise<{ transcript: string; languageCode?: string }> {
  const form = new FormData();
  const blob = new Blob([new Uint8Array(options.audioBuffer)], {
    type: options.mimeType,
  });
  form.append("file", blob, options.filename);
  form.append("model", "saaras:v4");
  form.append("mode", options.mode ?? "codemix");

  if (options.languageCode) {
    form.append("language_code", options.languageCode);
  }

  form.append(
    "keyterms",
    JSON.stringify([
      "rupaye",
      "rupees",
      "auto",
      "chai",
      "UPI",
      "GPay",
      "PhonePe",
      "Swiggy",
      "Zomato",
    ]),
  );

  const response = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
    method: "POST",
    headers: {
      "api-subscription-key": env.SARVAM_API_KEY,
    },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Sarvam STT error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as {
    transcript?: string;
    language_code?: string;
  };

  if (!data.transcript) {
    throw new Error("Sarvam STT returned an empty transcript");
  }

  return { transcript: data.transcript, languageCode: data.language_code };
}

export async function sarvamTranslate(options: {
  input: string;
  targetLanguageCode: string;
  sourceLanguageCode?: string;
  mode?: "formal" | "classic-colloquial" | "modern-colloquial" | "code-mixed";
}): Promise<string> {
  const response = await fetch(`${SARVAM_BASE_URL}/translate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": env.SARVAM_API_KEY,
    },
    body: JSON.stringify({
      input: options.input.slice(0, 1000),
      source_language_code: options.sourceLanguageCode ?? "auto",
      target_language_code: options.targetLanguageCode,
      model: "mayura:v1",
      mode: options.mode ?? "code-mixed",
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(
      `Sarvam Translate error (${response.status}): ${errorText}`,
    );
  }

  const data = (await response.json()) as { translated_text?: string };
  if (!data.translated_text) {
    throw new Error("Sarvam Translate returned empty text");
  }

  return data.translated_text;
}
