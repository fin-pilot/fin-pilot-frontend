import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  TrendingUp,
  Wallet,
  Brain,
  PieChart,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FinPilot — Smarter personal finance with ML forecasting" },
      {
        name: "description",
        content:
          "Track every account, set budgets, and let SARIMA forecasting predict your spending.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { t } = useTranslation();
  const features = [
    { icon: Wallet, title: t("landing.features.multi.title"), desc: t("landing.features.multi.desc") },
    { icon: TrendingUp, title: t("landing.features.forecast.title"), desc: t("landing.features.forecast.desc") },
    { icon: Brain, title: t("landing.features.nlp.title"), desc: t("landing.features.nlp.desc") },
    { icon: PieChart, title: t("landing.features.budgets.title"), desc: t("landing.features.budgets.desc") },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Wallet className="h-4 w-4" />
            </div>
            FinPilot
          </Link>
          <nav className="flex items-center gap-2">
            <LanguageSwitcher className="mr-2" />
            <Link to="/login">
              <Button variant="ghost">{t("landing.login")}</Button>
            </Link>
            <Link to="/register">
              <Button>{t("landing.getStarted")}</Button>
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
          <Brain className="h-3 w-3" />
          {t("landing.badge")}
        </div>
        <h1 className="mt-6 text-balance text-5xl font-semibold tracking-tight md:text-6xl">
          {t("landing.headline1")}
          <br />
          <span className="text-primary">{t("landing.headline2")}</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-muted-foreground">
          {t("landing.subhead")}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/register">
            <Button size="lg" className="gap-2">
              {t("landing.ctaCreate")} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="outline">
              {t("landing.ctaLogin")}
            </Button>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <Card key={f.title} className="p-6 transition-shadow hover:shadow-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-6 text-sm text-muted-foreground">
          © {new Date().getFullYear()} FinPilot. {t("landing.footer")}
        </div>
      </footer>
    </div>
  );
}
