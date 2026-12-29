export const EXPENSE_CATEGORIES = [
  "Food",
  "Groceries",
  "Transport",
  "Bills",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Rent",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_METHODS = [
  "UPI",
  "Cash",
  "Card",
  "BankTransfer",
  "Unknown",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type ExtractedTransaction = {
  amount: number;
  currency: "INR";
  category: ExpenseCategory;
  description: string;
  transactionDate: string; // YYYY-MM-DD
  merchant?: string | null;
  paymentMethod: PaymentMethod;
};

export type ExtractionResult = {
  transactions: ExtractedTransaction[];
  notes?: string;
  needsClarification: boolean;
};

export type ExpenseRecord = {
  id: string;
  amount: string;
  currency: string;
  category: ExpenseCategory;
  description: string;
  merchant: string | null;
  paymentMethod: PaymentMethod;
  transactionDate: string;
  sourceText: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AnalyticsPeriod = "today" | "week" | "month";

export type CategoryBreakdown = {
  category: ExpenseCategory;
  total: string;
  count: number;
  percentage: number;
};

export type AnalyticsSummary = {
  period: AnalyticsPeriod;
  from: string;
  to: string;
  currency: string;
  totalSpent: string;
  transactionCount: number;
  topCategory: CategoryBreakdown | null;
  byCategory: CategoryBreakdown[];
};

export type DailyPoint = {
  date: string;
  total: string;
  count: number;
};

export type DailySeriesResponse = {
  days: number;
  from: string;
  to: string;
  currency: string;
  series: DailyPoint[];
};

export const LANGUAGE_OPTIONS = [
  { code: "hi", label: "हिंदी" },
  { code: "hinglish", label: "Hinglish" },
  { code: "en", label: "English" },
  { code: "bn", label: "বাংলা" },
  { code: "ta", label: "தமிழ்" },
  { code: "te", label: "తెలుగు" },
  { code: "mr", label: "मराठी" },
  { code: "gu", label: "ગુજરાતી" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "ml", label: "മലയാളം" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "od", label: "ଓଡ଼ିଆ" },
] as const;

export type AppLanguage = (typeof LANGUAGE_OPTIONS)[number]["code"];
