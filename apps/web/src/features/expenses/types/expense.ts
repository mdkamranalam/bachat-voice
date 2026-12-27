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
  amount: string; // Exact decimal string from API (e.g., "250.00")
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
