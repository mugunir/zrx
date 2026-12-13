import { cn } from "@/lib/utils";
import type { MarketCode } from "@/lib/markets";

const MARKET_STYLES: Record<MarketCode, string> = {
  NSE: "border-mint/30 bg-mint/10 text-mint",
  BSE: "border-amber/30 bg-amber/10 text-amber",
  NYSE: "border-violet/30 bg-violet/10 text-violet",
  NASDAQ: "border-sky-400/30 bg-sky-400/10 text-sky-300",
};

export function MarketBadge({
  market,
  className,
}: {
  market: MarketCode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider",
        MARKET_STYLES[market],
        className,
      )}
    >
      {market}
    </span>
  );
}

export function ChangePill({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const up = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums",
        up ? "bg-up/10 text-up" : "bg-down/10 text-down",
        className,
      )}
    >
      {up ? "▲" : "▼"} {Math.abs(value).toFixed(2)}%
    </span>
  );
}

export function Pill({
  children,
  className,
  tone = "neutral",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "neutral" | "mint" | "violet" | "amber" | "down";
}) {
  const tones = {
    neutral: "border-line bg-white/[0.04] text-white/60",
    mint: "border-mint/30 bg-mint/10 text-mint",
    violet: "border-violet/30 bg-violet/10 text-violet",
    amber: "border-amber/30 bg-amber/10 text-amber",
    down: "border-down/30 bg-down/10 text-down",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
