import { extractExpensesFromText } from "../src/features/expenses/expense.parser.js";

const testCases = [
  "I spent 500 rupees on groceries.",
  "Aaj maine 250 rupaye lunch pe aur 120 rupaye auto mein kharch kiye.",
  "Yesterday I paid 1200 for electricity bill via GPay.",
  "आज सुबह 40 रुपये की चाय और 60 रुपये का नाश्ता किया।",
  "I bought vegetables today.", // missing amount -> needsClarification: true
  "Hello, how are you?", // not an expense -> transactions: []
];

async function main() {
  for (const input of testCases) {
    console.log("\nInput:", input);
    const result = await extractExpensesFromText(input);
    console.log(JSON.stringify(result, null, 2));
  }
}

main().catch((err) => {
  console.error("Extraction test failed:", err);
  process.exit(1);
});