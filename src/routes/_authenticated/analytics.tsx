import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useSummary,
  useMlForecastPredict,
  useMlStatus,
  useMlMetrics,
  useRecommendations,
  useAnomalies,
  useCashflow,
  useSpendingByCategory,
} from "@/lib/queries";
import { api } from "@/lib/api";
import type { RecommendationTier, TrainingStatus } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { toast } from "sonner";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  XCircle,
  Lightbulb,
} from "lucide-react";
import { formatMoney, formatDate, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — FinPilot" }] }),
  component: AnalyticsPage,
});

const TIER_STYLES: Record<RecommendationTier, string> = {
  preventive: "bg-[color:var(--chart-1)]/15 text-[color:var(--chart-1)]",
  optimisation: "bg-[color:var(--chart-2)]/15 text-[color:var(--chart-2)]",
  strategic: "bg-[color:var(--chart-4)]/15 text-[color:var(--chart-4)]",
};

function AnalyticsPage() {
  const { t } = useTranslation();
  const { data: summary } = useSummary();
  const { data: status } = useMlStatus();
  const { data: forecast, isError: forecastErr, error: forecastErrObj } =
    useMlForecastPredict(12);
  const { data: metrics } = useMlMetrics();
  const { data: recs } = useRecommendations();
  const { data: anomalies } = useAnomalies(30);
  const { data: cashflow } = useCashflow({ interval: "monthly" });
  const { data: catSpend } = useSpendingByCategory();
  const qc = useQueryClient();

  const train = useMutation({
    mutationFn: () => api("/api/ml/forecast/train", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ml-status"] });
      qc.invalidateQueries({ queryKey: ["ml-forecast-predict"] });
      toast.success(t("analytics.trainingStarted"));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const isTraining =
    status?.training_status === "training" ||
    status?.training_status === "pending";

  const categoryData = (catSpend ?? []).map((c) => ({
    name: c.category_name,
    value: c.amount,
  }));

  const cashflowData = (cashflow ?? []).map((c) => ({
    date: c.date,
    income: c.income,
    expense: c.expense,
  }));

  const forecastData =
    forecast?.weeks?.map((w) => ({
      week: w.week_start.slice(5),
      value: w.predicted_expense,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("analytics.title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("analytics.subtitle")}
        </p>
      </div>

      {/* ── Forecast + status ───────────────────────────────────── */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-medium">{t("analytics.forecastTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("analytics.forecastSubtitle")}
            </p>
            <StatusBadges status={status?.training_status ?? null} />
            {status?.last_trained_at && (
              <p className="mt-2 text-xs text-muted-foreground">
                {t("analytics.lastTrained")}: {formatDateTime(status.last_trained_at)}
                {status.n_training_samples != null && (
                  <>
                    {" · "}
                    {t("analytics.samples", { n: status.n_training_samples })}
                  </>
                )}
              </p>
            )}
            {status?.error_message && (
              <p className="mt-2 text-xs text-[color:var(--destructive)]">
                {status.error_message}
              </p>
            )}
          </div>
          <Button
            onClick={() => train.mutate()}
            disabled={train.isPending || isTraining}
            className="gap-2"
          >
            {isTraining ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isTraining
              ? t("analytics.training")
              : t("analytics.trainForecast")}
          </Button>
        </div>

        <div className="mt-6 h-72">
          {forecastErr ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {(forecastErrObj as any)?.message || t("analytics.forecastUnavailable")}
            </div>
          ) : !forecast || forecast.is_cold_start || forecastData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <Sparkles className="h-6 w-6" />
              <div>{t("analytics.coldStart")}</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecastData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="week" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  formatter={(v: any) =>
                    formatMoney(Number(v), forecast.base_currency)
                  }
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="var(--chart-2)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        {forecast && !forecast.is_cold_start && (
          <p className="mt-2 text-xs text-muted-foreground">
            {t("analytics.modelUsed")}: {forecast.model_used} ·{" "}
            {t("analytics.generatedAt")}: {formatDateTime(forecast.generated_at)}
          </p>
        )}
      </Card>

      {/* ── Cashflow ───────────────────────────────────────────── */}
      <Card className="p-6">
        <h2 className="mb-4 font-medium">{t("analytics.cashflow")}</h2>
        <div className="h-72">
          {cashflowData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {t("common.noData")}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cashflowData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  formatter={(v: any) => formatMoney(Number(v))}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="income"
                  stroke="var(--income)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  stroke="var(--expense)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* ── Spending by category ──────────────────────────────── */}
      <Card className="p-6">
        <h2 className="mb-4 font-medium">{t("analytics.spendingByCategory")}</h2>
        <div className="h-72">
          {categoryData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {t("common.noData")}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  formatter={(v: any) => formatMoney(Number(v))}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="value" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* ── Recommendations (tiered) ──────────────────────────── */}
      <Card className="p-6">
        <h2 className="mb-4 flex items-center gap-2 font-medium">
          <Lightbulb className="h-4 w-4" />
          {t("analytics.recommendations")}
        </h2>
        {!recs || recs.recommendations.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("analytics.noRecommendations")}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {recs.recommendations.map((r, i) => (
              <div
                key={i}
                className="rounded-md border border-border bg-card p-4"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${TIER_STYLES[r.tier]}`}
                  >
                    {t(`analytics.tier.${r.tier}`)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {Math.round(r.confidence * 100)}%
                  </span>
                </div>
                <div className="text-sm font-medium">{r.category}</div>
                <p className="mt-2 text-sm text-muted-foreground">{r.diagnosis}</p>
                <p className="mt-2 text-sm">
                  <span className="font-medium">{t("analytics.action")}:</span>{" "}
                  {r.action}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("analytics.projectedEffect")}: {r.projected_effect}
                </p>
              </div>
            ))}
          </div>
        )}
        {recs?.generated_at && (
          <p className="mt-3 text-xs text-muted-foreground">
            {t("analytics.generatedAt")}: {formatDateTime(recs.generated_at)}
          </p>
        )}
      </Card>

      {/* ── Anomalies ─────────────────────────────────────────── */}
      <Card className="p-6">
        <h2 className="mb-4 flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4" />
          {t("analytics.anomalies")}
        </h2>
        {!anomalies || anomalies.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("analytics.noAnomalies")}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {anomalies.map((a, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div>
                  <div className="text-sm font-medium">{a.description}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(a.date)} ·{" "}
                    <Badge
                      variant={a.anomaly_level === "high" ? "destructive" : "secondary"}
                      className="ml-1"
                    >
                      {a.anomaly_level}
                    </Badge>
                  </div>
                </div>
                <div className="font-mono text-sm tabular-nums">
                  {formatMoney(a.amount)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* ── Model metrics ─────────────────────────────────────── */}
      {metrics && (metrics.categoriser || metrics.forecasting) && (
        <Card className="p-6">
          <h2 className="mb-4 font-medium">{t("analytics.modelMetrics")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <MetricsBlock
              title={t("analytics.categoriserMetrics")}
              data={metrics.categoriser}
            />
            <MetricsBlock
              title={t("analytics.forecastingMetrics")}
              data={metrics.forecasting}
            />
          </div>
        </Card>
      )}

      {/* daily totals fallback */}
      {summary?.daily_totals && summary.daily_totals.length > 0 && (
        <Card className="p-6">
          <h2 className="mb-4 font-medium">{t("dashboard.dailyNet")}</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary.daily_totals}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  formatter={(v: any) => formatMoney(Number(v))}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Line type="monotone" dataKey="amount" stroke="var(--primary)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}

function StatusBadges({ status }: { status: TrainingStatus | null }) {
  const { t } = useTranslation();
  if (!status) return null;
  const map: Record<TrainingStatus, { cls: string; icon: any; label: string }> = {
    pending: {
      cls: "bg-muted text-muted-foreground",
      icon: Loader2,
      label: t("analytics.status.pending"),
    },
    training: {
      cls: "bg-[color:var(--chart-1)]/15 text-[color:var(--chart-1)]",
      icon: Loader2,
      label: t("analytics.status.training"),
    },
    ready: {
      cls: "bg-[color:var(--income)]/15 text-[color:var(--income)]",
      icon: CheckCircle2,
      label: t("analytics.status.ready"),
    },
    failed: {
      cls: "bg-[color:var(--destructive)]/15 text-[color:var(--destructive)]",
      icon: XCircle,
      label: t("analytics.status.failed"),
    },
  };
  const v = map[status];
  const Icon = v.icon;
  const animate = status === "training" || status === "pending";
  return (
    <span
      className={`mt-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${v.cls}`}
    >
      <Icon className={`h-3 w-3 ${animate ? "animate-spin" : ""}`} />
      {v.label}
    </span>
  );
}

function MetricsBlock({
  title,
  data,
}: {
  title: string;
  data: Record<string, number | string | null> | null;
}) {
  if (!data || Object.keys(data).length === 0) {
    return (
      <div>
        <h3 className="mb-2 text-sm font-medium">{title}</h3>
        <p className="text-xs text-muted-foreground">—</p>
      </div>
    );
  }
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {Object.entries(data)
          .filter(([, v]) => v !== null && typeof v !== "object")
          .map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-mono tabular-nums">
                {typeof v === "number" ? v.toFixed(4) : String(v ?? "—")}
              </dd>
            </div>
          ))}
      </dl>
    </div>
  );
}
