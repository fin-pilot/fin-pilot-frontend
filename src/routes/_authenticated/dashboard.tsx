import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { useAccounts, useSummary, useTransactions, useForecast } from "@/lib/queries";
import { formatMoney, formatDate } from "@/lib/format";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { TrendingUp, TrendingDown, Wallet, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — FinPilot" }] }),
  component: Dashboard,
});

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function Dashboard() {
  const { t } = useTranslation();
  const { data: accounts } = useAccounts();
  const { data: summary } = useSummary();
  const { data: txns } = useTransactions({ limit: 5 });
  const { data: forecast } = useForecast();

  const totalBalance = accounts?.reduce((s, a) => s + a.balance, 0) ?? 0;
  const currency = accounts?.[0]?.currency ?? "UAH";

  const dailyData = summary?.daily_totals?.slice(-30) ?? [];
  const categoryData = Object.entries(summary?.by_category ?? {}).map(([name, value]) => ({
    name,
    value: Math.abs(value),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("dashboard.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Kpi
          icon={<Wallet className="h-4 w-4" />}
          label={t("dashboard.totalBalance")}
          value={formatMoney(totalBalance, currency)}
        />
        <Kpi
          icon={<TrendingUp className="h-4 w-4 text-[color:var(--income)]" />}
          label={t("dashboard.income")}
          value={formatMoney(summary?.total_income ?? 0, currency)}
          accent="income"
        />
        <Kpi
          icon={<TrendingDown className="h-4 w-4 text-[color:var(--expense)]" />}
          label={t("dashboard.expenses")}
          value={formatMoney(summary?.total_expenses ?? 0, currency)}
          accent="expense"
        />
        <Kpi
          icon={<ArrowUpDown className="h-4 w-4" />}
          label={t("dashboard.net")}
          value={formatMoney(summary?.net_balance ?? 0, currency)}
          accent={(summary?.net_balance ?? 0) >= 0 ? "income" : "expense"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 font-medium">{t("dashboard.dailyNet")}</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 font-medium">{t("dashboard.byCategory")}</h2>
          {categoryData.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("common.noData")}</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">{t("dashboard.recentTx")}</h2>
            <Link to="/transactions" className="text-sm text-primary hover:underline">
              {t("common.viewAll")}
            </Link>
          </div>
          {!txns || txns.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.noTx")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {txns.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="text-sm font-medium">{t.description || "—"}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(t.transaction_date)}
                    </div>
                  </div>
                  <div
                    className={
                      "tabular-nums font-mono text-sm " +
                      (t.transaction_type === "income"
                        ? "text-[color:var(--income)]"
                        : t.transaction_type === "expense"
                          ? "text-[color:var(--expense)]"
                          : "")
                    }
                  >
                    {t.transaction_type === "income" ? "+" : t.transaction_type === "expense" ? "−" : ""}
                    {formatMoney(t.amount, currency)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">{t("dashboard.forecast")}</h2>
            <Link to="/analytics" className="text-sm text-primary hover:underline">
              {t("dashboard.generate")}
            </Link>
          </div>
          {!forecast || forecast.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("dashboard.forecastHint")}
            </p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecast.map((f) => ({ date: f.target_date.slice(0, 10), amount: f.predicted_amount }))}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Line type="monotone" dataKey="amount" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  accent,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  accent?: "income" | "expense";
}) {
  return (
    <Card
      className={cn(
        "p-5 border-t-2",
        accent === "income"
          ? "border-t-[color:var(--income)]"
          : accent === "expense"
            ? "border-t-[color:var(--expense)]"
            : "border-t-transparent",
      )}
    >
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </div>
      <div
        className={cn(
          "mt-2 font-mono text-2xl font-semibold tabular-nums",
          accent === "income"
            ? "text-[color:var(--income)]"
            : accent === "expense"
              ? "text-[color:var(--expense)]"
              : "",
        )}
      >
        {value}
      </div>
    </Card>
  );
}
