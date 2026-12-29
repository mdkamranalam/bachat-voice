export const APP_LANGUAGES = [
  "hi",
  "hinglish",
  "en",
  "bn",
  "ta",
  "te",
  "mr",
  "gu",
  "kn",
  "ml",
  "pa",
  "od",
] as const;

export type AppLanguage = (typeof APP_LANGUAGES)[number];

export const LANGUAGE_TO_BCP47: Record<AppLanguage, string> = {
  hi: "hi-IN",
  hinglish: "hi-IN",
  en: "en-IN",
  bn: "bn-IN",
  ta: "ta-IN",
  te: "te-IN",
  mr: "mr-IN",
  gu: "gu-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  pa: "pa-IN",
  od: "od-IN",
};

export function needsTranslation(lang: AppLanguage): boolean {
  return lang !== "hi" && lang !== "hinglish" && lang !== "en";
}
