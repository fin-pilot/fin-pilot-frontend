import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { api, tokenStore } from "@/lib/api";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const current = (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);

  const change = async (lng: "en" | "uk") => {
    if (lng === current) return;
    await i18n.changeLanguage(lng);
    // Persist on backend if signed in (best-effort).
    if (tokenStore.get()) {
      try {
        await api("/api/users/me", { method: "PUT", body: { locale: lng } });
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-background p-0.5 text-xs font-medium",
        className,
      )}
      role="group"
      aria-label="Language"
    >
      {(["en", "uk"] as const).map((lng) => (
        <button
          key={lng}
          type="button"
          onClick={() => void change(lng)}
          className={cn(
            "rounded px-2 py-1 transition-colors",
            current === lng
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
          aria-pressed={current === lng}
        >
          {lng === "en" ? "EN" : "UA"}
        </button>
      ))}
    </div>
  );
}
