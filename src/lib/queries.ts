import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  Account,
  Category,
  Transaction,
  Budget,
  Forecast,
  SummaryResponse,
  CategorySpending,
  CashflowData,
  BudgetUtilization,
  AnomalyItem,
  RecommendationsResponse,
  Goal,
  Recurring,
  ForecastStatusResponse,
  MLStatusResponse,
  ModelMetricsResponse,
} from "@/lib/types";

export const useAccounts = () =>
  useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts/"),
  });

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("/api/categories/"),
  });

export interface TransactionFilters {
  limit?: number;
  skip?: number;
  start_date?: string;
  end_date?: string;
  account_id?: string;
  category_id?: string;
  transaction_type?: string;
}

export const useTransactions = (filters: TransactionFilters = {}) => {
  const query = { limit: 100, skip: 0, ...filters };
  const cleaned: Record<string, any> = {};
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== "" && v !== null) cleaned[k] = v;
  }
  return useQuery({
    queryKey: ["transactions", cleaned],
    queryFn: () => api<Transaction[]>("/api/transactions/", { query: cleaned }),
  });
};

export const useBudgets = () =>
  useQuery({
    queryKey: ["budgets"],
    queryFn: () => api<Budget[]>("/api/budgets/"),
  });

export const useSummary = (params?: { start_date?: string; end_date?: string }) =>
  useQuery({
    queryKey: ["summary", params],
    queryFn: () =>
      api<SummaryResponse>("/api/analytics/summary", { query: params }),
  });

export const useForecast = () =>
  useQuery({
    queryKey: ["forecast"],
    queryFn: () => api<Forecast[]>("/api/analytics/forecast"),
  });

export const useSpendingByCategory = (params?: {
  start_date?: string;
  end_date?: string;
  transaction_type?: string;
}) =>
  useQuery({
    queryKey: ["spending-by-category", params],
    queryFn: () =>
      api<CategorySpending[]>("/api/analytics/spending-by-category", {
        query: params,
      }),
  });

export const useCashflow = (params?: {
  start_date?: string;
  end_date?: string;
  interval?: "daily" | "weekly" | "monthly";
}) =>
  useQuery({
    queryKey: ["cashflow", params],
    queryFn: () =>
      api<CashflowData[]>("/api/analytics/cashflow", { query: params }),
  });

export const useBudgetUtilization = () =>
  useQuery({
    queryKey: ["budget-utilization"],
    queryFn: () =>
      api<BudgetUtilization[]>("/api/analytics/budget-utilization"),
  });

export const useAnomalies = (window_days = 30) =>
  useQuery({
    queryKey: ["anomalies", window_days],
    queryFn: () =>
      api<AnomalyItem[]>("/api/analytics/anomalies", {
        query: { window_days },
      }),
  });

export const useRecommendations = () =>
  useQuery({
    queryKey: ["recommendations"],
    queryFn: () =>
      api<RecommendationsResponse>("/api/analytics/recommendations"),
  });

export const useGoals = () =>
  useQuery({ queryKey: ["goals"], queryFn: () => api<Goal[]>("/api/goals/") });

export const useRecurring = () =>
  useQuery({
    queryKey: ["recurring"],
    queryFn: () => api<Recurring[]>("/api/recurring/"),
  });

export const useMlForecastPredict = (horizon = 12, enabled = true) =>
  useQuery({
    queryKey: ["ml-forecast-predict", horizon],
    queryFn: () =>
      api<ForecastStatusResponse>("/api/ml/forecast/predict", {
        query: { horizon },
      }),
    enabled,
    retry: false,
  });

export const useMlStatus = (enabled = true) =>
  useQuery({
    queryKey: ["ml-status"],
    queryFn: () => api<MLStatusResponse>("/api/ml/status"),
    enabled,
    retry: false,
    refetchInterval: (q) => {
      const s = q.state.data?.training_status;
      return s === "training" || s === "pending" ? 4000 : false;
    },
  });

export const useMlMetrics = (enabled = true) =>
  useQuery({
    queryKey: ["ml-metrics"],
    queryFn: () => api<ModelMetricsResponse>("/api/ml/metrics"),
    enabled,
    retry: false,
  });
