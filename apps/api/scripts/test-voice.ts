import { writeFile } from "node:fs/promises";
import { sarvamTextToSpeech, sarvamTranscribeAudio } from "../src/lib/sarvam.js";
import { extractExpensesFromText } from "../src/features/expenses/expense.parser.js";

const SAMPLE_TEXT =
  "Aaj maine 250 rupaye lunch pe aur 120 rupaye auto mein kharch kiye.";
const OUTPUT_WAV = "/tmp/bachat-voice-test.wav";

async function main() {
  console.log("1) Bulbul v4 Flash (TTS) -> generating audio...");
  const audioBase64 = await sarvamTextToSpeech({
    text: SAMPLE_TEXT,
    languageCode: "hi-IN",
    speaker: "kavya_hi_conversational",
  });
  const audioBuffer = Buffer.from(audioBase64, "base64");
  await writeFile(OUTPUT_WAV, audioBuffer);
  console.log(`   Saved ${audioBuffer.length} bytes to ${OUTPUT_WAV}`);

  console.log("\n2) Saaras v4 (STT) -> transcribing generated audio...");
  const stt = await sarvamTranscribeAudio({
    audioBuffer,
    filename: "bachat-voice-test.wav",
    mimeType: "audio/wav",
    mode: "codemix",
  });
  console.log("   Transcript:", stt.transcript);
  if (stt.languageCode) {
    console.log("   Detected language:", stt.languageCode);
  }

  console.log("\n3) Sarvam 105B (Extraction) -> parsing transcript...");
  const extracted = await extractExpensesFromText(stt.transcript);
  console.log(JSON.stringify(extracted, null, 2));
}

main().catch((err) => {
  console.error(
    "Voice round-trip test failed:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
