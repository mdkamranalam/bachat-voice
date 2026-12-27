import { apiRequest } from "../../../lib/api";
import type {
  AnalyticsPeriod,
  AnalyticsSummary,
  DailySeriesResponse,
  ExpenseCategory,
  ExpenseRecord,
  ExtractedTransaction,
  ExtractionResult,
} from "../types/expense";

export const expensesApi = {
  extract(text: string): Promise<ExtractionResult> {
    return apiRequest<ExtractionResult>("/api/expenses/extract", {
      method: "POST",
      body: JSON.stringify({ text }),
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
};
