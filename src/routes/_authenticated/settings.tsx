import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useMlStatus } from "@/lib/queries";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LanguageSwitcher } from "@/components/language-switcher";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — FinPilot" }] }),
  component: SettingsPage,
});

const CURRENCIES = ["UAH", "USD", "EUR", "GBP", "PLN"];

function SettingsPage() {
  const { t } = useTranslation();
  const { user, refresh, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [currency, setCurrency] = useState(user?.base_currency ?? "UAH");
  const [saving, setSaving] = useState(false);
  const { data: status } = useMlStatus();

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setEmail(user.email);
      setCurrency(user.base_currency);
    }
  }, [user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/users/me", {
        method: "PUT",
        body: { full_name: fullName, email, base_currency: currency },
      });
      await refresh();
      toast.success(t("settings.profileUpdated"));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("settings.subtitle")}</p>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 font-medium">{t("settings.profile")}</h2>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label>{t("auth.fullName")}</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <Label>{t("auth.email")}</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label>{t("settings.baseCurrency")}</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("settings.baseCurrencyDesc")}
            </p>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? t("common.saving") : t("settings.saveChanges")}
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="mb-2 font-medium">{t("settings.language")}</h2>
        <p className="mb-4 text-sm text-muted-foreground">{t("settings.languageDesc")}</p>
        <LanguageSwitcher />
      </Card>

      {status && (
        <Card className="p-6">
          <h2 className="mb-4 font-medium">{t("settings.mlStatus")}</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{t("settings.categoriser")}</dt>
            <dd>
              {status.categoriser_loaded ? t("common.yes") : t("common.no")}
            </dd>
            <dt className="text-muted-foreground">{t("settings.sarima")}</dt>
            <dd>{status.sarima_loaded ? t("common.yes") : t("common.no")}</dd>
            <dt className="text-muted-foreground">{t("analytics.training")}</dt>
            <dd>{status.training_status ?? "—"}</dd>
            {status.last_trained_at && (
              <>
                <dt className="text-muted-foreground">{t("analytics.lastTrained")}</dt>
                <dd>{formatDateTime(status.last_trained_at)}</dd>
              </>
            )}
            {status.n_training_samples != null && (
              <>
                <dt className="text-muted-foreground">{t("settings.samples")}</dt>
                <dd>{status.n_training_samples}</dd>
              </>
            )}
            {status.error_message && (
              <>
                <dt className="text-muted-foreground">{t("common.error")}</dt>
                <dd className="text-[color:var(--destructive)]">
                  {status.error_message}
                </dd>
              </>
            )}
          </dl>
        </Card>
      )}

      <Card className="p-6">
        <h2 className="mb-2 font-medium">{t("settings.session")}</h2>
        <p className="mb-4 text-sm text-muted-foreground">{t("settings.sessionDesc")}</p>
        <Button variant="outline" onClick={logout} className="gap-2">
          <LogOut className="h-4 w-4" />
          {t("nav.logout")}
        </Button>
      </Card>
    </div>
  );
}
