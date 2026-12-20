import { Dimensions, Platform } from "react-native";

export const PALETTE = {
  bg: "#f7f8fc",
  surface: "#ffffff",
  text: "#0f172a",
  subtext: "#64748b",
  border: "#eef2f7",
  primary: "#4f46e5", // swap here to match the app's brand colour
  primarySoft: "#eef2ff",
  success: "#16a34a",
  successSoft: "#f0fdf4",
  warning: "#f59e0b",
  danger: "#dc2626",
  dangerSoft: "#fef2f2",
} as const;

export const MONO = Platform.select({ ios: "Courier", default: "monospace" });

export const CARD_PADDING = 30;
export const CARD_ASPECT = 1.586; // ISO/IEC 7810 ID-1
export const CARD_WIDTH = Dimensions.get("window").width - CARD_PADDING * 2;

export const fmtMoney = (minor?: number | null, currency = "GHS") => {
  const amount = Number(minor ?? 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

export const fmtDate = (value?: string | Date | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export const fmtExpiryShort = (value?: string | Date | null) => {
  if (!value) return "••/••";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "••/••";
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(-2)}`;
};

export const daysUntil = (value?: string | Date | null) => {
  if (!value) return null;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? null : Math.ceil((ts - Date.now()) / 86_400_000);
};

export const groupBy4 = (s: string) => s.replace(/(.{4})(?=.)/g, "$1 ");

/** "1234567812345678" → "•••• •••• •••• 5678" */
export const maskedFromDigits = (digits: string) =>
  groupBy4("•".repeat(Math.max(0, digits.length - 4)) + digits.slice(-4));

/** Handles a number the backend already masked ("****1234"). */
export const maskCardNumber = (raw?: string | null) => {
  const value = String(raw ?? "").trim();
  if (!value) return "•••• •••• •••• ••••";
  if (/[*•]/.test(value)) return value.replace(/\*/g, "•");
  const digits = value.replace(/\D/g, "");
  return digits ? groupBy4(digits) : value;
};

export const errText = (err: any, fallback = "Something went wrong") => {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
};
