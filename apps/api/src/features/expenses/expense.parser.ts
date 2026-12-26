import { sarvamChat } from "../../lib/sarvam.js";
import {
  EXPENSE_CATEGORIES,
  extractionResultSchema,
  type ExtractionResult,
} from "./expense.schema.js";

// 1. Anchor relative dates ("aaj", "kal", "yesterday") to IST
export function getTodayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// 2. Defensively extract the JSON object even if the model wraps it in ```json ... ```
function extractJsonObject(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model output did not contain a JSON object");
  }

  return candidate.slice(start, end + 1);
}

// 3. Call Sarvam 105B and validate with Zod
export async function extractExpensesFromText(
  text: string,
): Promise<ExtractionResult> {
  const today = getTodayIST();

  const systemPrompt = `You are a financial expense extraction engine for an Indian personal finance app.
Today's date (Asia/Kolkata) is ${today}.

Extract all personal expenses mentioned in the user's message (English, Hindi, Hinglish, or other Indian languages).
Return ONLY valid JSON with this exact shape:
{
  "transactions": [
    {
      "amount": 250,
      "currency": "INR",
      "category": "Food",
      "description": "Lunch",
      "transactionDate": "${today}",
      "merchant": null,
      "paymentMethod": "Unknown"
    }
  ],
  "needsClarification": false,
  "notes": ""
}

Rules:
- Allowed categories: ${EXPENSE_CATEGORIES.join(", ")}.
- Allowed paymentMethod: UPI, Cash, Card, BankTransfer, Unknown.
- Resolve relative dates ("aaj", "today", "kal", "yesterday") relative to ${today}.
- If an expense has NO clear positive amount, DO NOT add it to "transactions" (never use 0 or null for amount). Leave it out of "transactions", set "needsClarification": true, and briefly ask for the missing amount in "notes".
- If there are multiple expenses, include each as a separate object in "transactions".
- Descriptions should be short, clean, and capitalized (e.g., "Auto ride", "Groceries").
- Never calculate totals or invent fields.`;

  const raw = await sarvamChat({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: text },
    ],
    temperature: 0.1,
    reasoningEffort: null,
  });

  const jsonString = extractJsonObject(raw);
  const parsedJson: unknown = JSON.parse(jsonString);
  const validated = extractionResultSchema.safeParse(parsedJson);

  if (!validated.success) {
    throw new Error(`Invalid extraction format: ${validated.error.message}`);
  }

  return validated.data;
}
