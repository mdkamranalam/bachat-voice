import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  SARVAM_API_KEY: z
    .string()
    .trim()
    .min(1, "SARVAM_API_KEY is required")
    .refine(
      (val) => val !== "your_sarvam_api_key_here",
      "Replace the placeholder SARVAM_API_KEY in apps/api/.env with your real key",
    ),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
