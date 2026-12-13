import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type Currency = "INR" | "USD";

export function money(
  value: number,
  currency: Currency,
  opts: Intl.NumberFormatOptions = {},
) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    ...opts,
  }).format(value);
}

export const inr = (v: number, opts?: Intl.NumberFormatOptions) =>
  money(v, "INR", opts);

export const usd = (v: number, opts?: Intl.NumberFormatOptions) =>
  money(v, "USD", opts);

export const signedPct = (v: number) =>
  `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;

export const signedMoney = (v: number, currency: Currency) =>
  `${v >= 0 ? "+" : "-"}${money(Math.abs(v), currency)}`;

export const compact = (v: number) =>
  new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);

/** Tailwind text color for a signed value. */
export const trendClass = (v: number) =>
  v > 0 ? "text-up" : v < 0 ? "text-down" : "text-white/60";

export function timeAgo(input: string | Date) {
  const date = typeof input === "string" ? new Date(input) : input;
  const diff = Math.max(0, Date.now() - date.getTime());
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
