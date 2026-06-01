export type TransactionType = "income" | "expense" | "transfer";
export type AccountType = "cash" | "card";
export type RecurringInterval = "daily" | "weekly" | "monthly" | "yearly";
export type Locale = "en" | "uk";

export interface User {
  id: string;
  email: string;
  full_name: string;
  base_currency: string;
  locale: Locale;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  account_type: AccountType;
  balance: number;
  currency: string;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  type: TransactionType;
}

export interface Transaction {
  id: string;
  account_id: string;
  category_id: string | null;
  destination_account_id: string | null;
  amount: number;
  description: string | null;
  transaction_type: TransactionType;
  transaction_date: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  limit_amount: number;
  spent_amount: number;
  start_date: string;
  end_date: string;
}

export interface SummaryResponse {
  total_income: number;
  total_expenses: number;
  net_balance: number;
  by_category: Record<string, number>;
  daily_totals: { date: string; amount: number }[];
}

export interface Forecast {
  target_date: string;
  predicted_amount: number;
  model_type: string;
}

// ── ML ────────────────────────────────────────────────────────────────────

export interface WeeklyForecastPoint {
  week_start: string;
  predicted_expense: number;
}

export interface ForecastStatusResponse {
  is_cold_start: boolean;
  model_used: string;
  weeks: WeeklyForecastPoint[];
  generated_at: string;
  base_currency: string;
}

export type TrainingStatus = "pending" | "training" | "ready" | "failed";

export interface MLStatusResponse {
  categoriser_loaded: boolean;
  sarima_loaded: boolean;
  training_status: TrainingStatus | null;
  last_trained_at: string | null;
  n_training_samples: number | null;
  error_message: string | null;
  base_currency: string;
}

export interface ModelMetricsResponse {
  categoriser: Record<string, number | string | null> | null;
  forecasting: Record<string, number | string | null> | null;
}

export interface PredictCategoryResponse {
  predicted_category_id: string | null;
  predicted_label: string | null;
  confidence: number;
  message: string;
  is_fallback: boolean;
}

export interface CategorySpending {
  category_name: string;
  amount: number;
  percentage: number;
}

export interface CashflowData {
  date: string;
  income: number;
  expense: number;
}

export interface BudgetUtilization {
  budget_id: string;
  budget_name: string;
  amount_limit: number;
  spent_amount: number;
  percentage: number;
  status: "green" | "yellow" | "red";
}

export interface AnomalyItem {
  transaction_id: string | null;
  date: string;
  description: string;
  amount: number;
  anomaly_level: "high" | "medium";
}

// ── Recommendations v2 (tiered) ───────────────────────────────────────────

export type RecommendationTier = "preventive" | "optimisation" | "strategic";

export interface RecommendationItem {
  tier: RecommendationTier;
  category: string;
  diagnosis: string;
  action: string;
  projected_effect: string;
  confidence: number;
}

export interface RecommendationsResponse {
  recommendations: RecommendationItem[];
  generated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface Recurring {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  account_id: string;
  category_id: string | null;
  type: string;
  interval: RecurringInterval;
  start_date: string | null;
  next_date: string;
  is_active: boolean;
}

export interface TransactionImportResult {
  created: number;
  skipped: number;
  errors: string[];
}
