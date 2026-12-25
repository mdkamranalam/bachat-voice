import { SarvamAIClient } from "sarvamai";
import { env } from "../src/config/env.js";

const client = new SarvamAIClient({
  apiSubscriptionKey: env.SARVAM_API_KEY,
});

async function main() {
  const response = await client.chat.completions({
    model: "sarvam-105b",
    messages: [
      {
        role: "user",
        content:
          "Namaste! Reply in one short Hinglish sentence confirming you are ready to help with Bachat Voice.",
      },
    ],
    temperature: 0.7,
    max_tokens: 500,
  });

  const reply = response.choices?.[0]?.message?.content;
  console.log("Sarvam reply:", reply);
}

main().catch((err) => {
  console.error("Sarvam test failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
