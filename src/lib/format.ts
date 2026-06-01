import i18n from "@/lib/i18n";

let defaultCurrency = "UAH";

export function setDefaultCurrency(c: string | null | undefined) {
  if (c && typeof c === "string") defaultCurrency = c;
}

export function getDefaultCurrency() {
  return defaultCurrency;
}

function dateLocale() {
  const lang = (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);
  return lang === "uk" ? "uk-UA" : "en-GB";
}

export function formatMoney(amount: number, currency?: string) {
  const lang = (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);
  const locale = lang === "uk" ? "uk-UA" : "en-GB";
  const cur = currency || defaultCurrency;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${cur}`;
  }
}

export function formatDate(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat(dateLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat(dateLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
