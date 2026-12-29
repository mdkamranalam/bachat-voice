import { Camera, Mic, Send, Loader2, Square } from "lucide-react";
import { type FormEvent, useRef } from "react";
import type { AppLanguage } from "../types/expense";

type Props = {
  value: string;
  language: AppLanguage;
  onChange: (val: string) => void;
  onSubmit: (text: string) => void;
  onMicClick: () => void;
  onScanReceipt: (file: File) => void;
  isExtracting: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  isScanning: boolean;
  recordingSeconds: number;
  maxSeconds: number;
};

const PLACEHOLDERS: Partial<Record<AppLanguage, string>> = {
  hi: '"आज मैंने 250 रुपये लंच पे खर्च किए"',
  hinglish: '"Aaj 250 lunch aur 120 auto pe kharch kiye"',
  en: '"I spent 250 on lunch today"',
};

const LEFT_BARS = [10, 18, 12, 26, 38, 22, 32, 16, 20, 10];
const RIGHT_BARS = [10, 20, 16, 32, 22, 38, 26, 12, 18, 10];

export function ExpenseInputBar({
  value,
  language,
  onChange,
  onSubmit,
  onMicClick,
  onScanReceipt,
  isExtracting,
  isRecording,
  isTranscribing,
  isScanning,
  recordingSeconds,
  maxSeconds,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isExtracting || isScanning) return;
    onSubmit(trimmed);
  }

  return (
    <section className="flex h-full flex-col justify-center rounded-3xl border border-[#E6E4F5] bg-[#F2F1FC] p-5 text-center sm:p-6">
      {/* Waveform + Centered Glowing Mic */}
      <div className="mb-3 flex items-center justify-center gap-2.5 sm:gap-4">
        <div
          className="hidden items-center gap-1.5 min-[380px]:flex"
          aria-hidden="true"
        >
          {LEFT_BARS.map((h, i) => (
            <span
              key={`l-${i}`}
              className={`w-1 rounded-full bg-[#B9B2F0] ${i < 3 ? "hidden sm:block" : ""}`}
              style={{ height: `${h}px`, opacity: 0.45 + (h / 40) * 0.5 }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onMicClick}
          disabled={isTranscribing || isExtracting}
          title={isRecording ? "Stop recording" : "Tap to speak your expense"}
          className={`relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-[0_8px_24px_-6px_rgba(79,70,229,0.45)] ring-1 transition hover:scale-105 active:scale-95 disabled:opacity-60 ${
            isRecording ? "animate-pulse ring-rose-300" : "ring-[#E2DFFC]"
          }`}
        >
          <span
            className={`flex h-full w-full items-center justify-center rounded-full text-white ${
              isRecording ? "bg-rose-500" : "bv-mic-gradient"
            }`}
          >
            {isTranscribing || isScanning ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : isRecording ? (
              <Square className="h-6 w-6 fill-current" />
            ) : (
              <Mic className="h-8 w-8" strokeWidth={2.2} />
            )}
          </span>
        </button>

        <div
          className="hidden items-center gap-1.5 min-[380px]:flex"
          aria-hidden="true"
        >
          {RIGHT_BARS.map((h, i) => (
            <span
              key={`r-${i}`}
              className={`w-1 rounded-full bg-[#B9B2F0] ${i >= RIGHT_BARS.length - 3 ? "hidden sm:block" : ""}`}
              style={{ height: `${h}px`, opacity: 0.45 + (h / 40) * 0.5 }}
            />
          ))}
        </div>
      </div>

      <h2 className="text-base font-bold text-[#151238]">
        {isScanning
          ? "Scanning receipt…"
          : isTranscribing
            ? "Transcribing your voice…"
            : isRecording
              ? `Listening… 0:${String(recordingSeconds).padStart(2, "0")} / 0:${maxSeconds}`
              : "Tap to Speak Your Expense"}
      </h2>
      <p className="mt-0.5 text-xs italic text-[#6B688A]">
        {PLACEHOLDERS[language] ?? PLACEHOLDERS.en}
      </p>

      {/* Clean inline text input for typing right away + Scan Receipt button */}
      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-5 flex w-full max-w-xl items-center gap-2 rounded-2xl border border-[#DFDCF2] bg-white p-1.5 shadow-sm focus-within:border-[#4B3BE0] focus-within:ring-2 focus-within:ring-[#4B3BE0]/15"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onScanReceipt(file);
          }}
        />
        <button
          type="button"
          disabled={isScanning || isExtracting || isTranscribing}
          onClick={() => fileInputRef.current?.click()}
          title="Scan receipt or bill (JPG, PNG, PDF)"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECEAFA] text-[#4B3BE0] transition hover:bg-[#DFDAF8] disabled:opacity-50"
        >
          {isScanning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
        </button>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or type your expense here…"
          className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-[#151238] placeholder:text-[#8E8BA8] focus:outline-none"
          disabled={isExtracting || isScanning}
        />
        <button
          type="submit"
          disabled={isExtracting || !value.trim()}
          className="bv-mic-gradient inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isExtracting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Parsing
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              Extract
            </>
          )}
        </button>
      </form>
    </section>
  );
}
