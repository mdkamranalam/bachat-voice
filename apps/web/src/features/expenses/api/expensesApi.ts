import { apiRequest } from "../../../lib/api";
import type {
  AnalyticsPeriod,
  AnalyticsSummary,
  AppLanguage,
  DailySeriesResponse,
  ExpenseCategory,
  ExpenseRecord,
  ExtractedTransaction,
  ExtractionResult,
} from "../types/expense";

export type BudgetItem = {
  id: string;
  month: string;
  category: ExpenseCategory | null;
  limitAmt: string;
  spent: string;
  remaining: string;
  percentUsed: number;
  status: "ok" | "warning" | "exceeded";
};

export type GoalItem = {
  id: string;
  name: string;
  targetAmt: string;
  currentAmt: string;
  percent: number;
  targetDate: string | null;
  createdAt: string;
};

export const expensesApi = {
  extract(text: string): Promise<ExtractionResult> {
    return apiRequest<ExtractionResult>("/api/expenses/extract", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
  },

  transcribe(
    audioBlob: Blob,
    filename: string,
    language: AppLanguage,
  ): Promise<{ transcript: string; languageCode?: string }> {
    const form = new FormData();
    form.append("audio", audioBlob, filename);
    form.append("language", language);

    return apiRequest<{ transcript: string; languageCode?: string }>(
      "/api/voice/transcribe",
      { method: "POST", body: form },
    );
  },

  speakSummary(
    period: AnalyticsPeriod,
    language: AppLanguage,
  ): Promise<{ text: string; audioBase64: string; mimeType: string }> {
    return apiRequest("/api/voice/speak-summary", {
      method: "POST",
      body: JSON.stringify({ period, language }),
    });
  },

  confirm(
    transactions: ExtractedTransaction[],
    sourceText?: string,
  ): Promise<{ expenses: ExpenseRecord[] }> {
    return apiRequest<{ expenses: ExpenseRecord[] }>("/api/expenses/confirm", {
      method: "POST",
      body: JSON.stringify({ transactions, sourceText }),
    });
  },

  list(filters?: {
    category?: ExpenseCategory | "";
    search?: string;
  }): Promise<{ expenses: ExpenseRecord[] }> {
    const params = new URLSearchParams();
    if (filters?.category) params.set("category", filters.category);
    if (filters?.search?.trim()) params.set("search", filters.search.trim());
    const qs = params.toString();
    return apiRequest<{ expenses: ExpenseRecord[] }>(
      `/api/expenses${qs ? `?${qs}` : ""}`,
    );
  },

  update(
    id: string,
    patch: Partial<ExtractedTransaction>,
  ): Promise<{ expense: ExpenseRecord }> {
    return apiRequest<{ expense: ExpenseRecord }>(`/api/expenses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/expenses/${id}`, {
      method: "DELETE",
    });
  },

  summary(period: AnalyticsPeriod): Promise<AnalyticsSummary> {
    return apiRequest<AnalyticsSummary>(
      `/api/analytics/summary?period=${period}`,
    );
  },

  daily(days = 7): Promise<DailySeriesResponse> {
    return apiRequest<DailySeriesResponse>(`/api/analytics/daily?days=${days}`);
  },

  getBudgets(): Promise<{ month: string; budgets: BudgetItem[] }> {
    return apiRequest("/api/budgets");
  },

  upsertBudget(
    limitAmt: number,
    category: ExpenseCategory | null = null,
  ): Promise<{ budget: { limitAmt: string } }> {
    return apiRequest("/api/budgets", {
      method: "PUT",
      body: JSON.stringify({ category, limitAmt }),
    });
  },

  getGoals(): Promise<{ goals: GoalItem[] }> {
    return apiRequest("/api/goals");
  },

  createGoal(input: {
    name: string;
    targetAmt: number;
    currentAmt: number;
  }): Promise<{ goal: GoalItem }> {
    return apiRequest("/api/goals", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  contributeGoal(id: string, addAmount: number): Promise<{ goal: GoalItem }> {
    return apiRequest(`/api/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ addAmount }),
    });
  },

  deleteGoal(id: string): Promise<void> {
    return apiRequest(`/api/goals/${id}`, { method: "DELETE" });
  },

  askAssistant(
    question: string,
    language: AppLanguage,
    speak = false,
  ): Promise<{ answer: string; audioBase64?: string; mimeType?: string }> {
    return apiRequest("/api/assistant/ask", {
      method: "POST",
      body: JSON.stringify({ question, language, speak }),
    });
  },

  scanReceipt(file: File): Promise<ExtractionResult & { rawText: string }> {
    const form = new FormData();
    form.append("receipt", file);
    return apiRequest<ExtractionResult & { rawText: string }>(
      "/api/expenses/scan-receipt",
      { method: "POST", body: form },
    );
  },
};
