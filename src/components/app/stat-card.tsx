import { AnimatedNumber } from "@/components/ui/animated-number";
import { Sparkline } from "@/components/ui/sparkline";
import { ChangePill } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number;
  locale?: "en-IN" | "en-US";
  currency?: "INR" | "USD";
  change?: number;
  hint?: string;
  spark: number[];
  tone?: "mint" | "violet" | "amber" | "up";
};

const TONES = {
  mint: "text-mint",
  violet: "text-violet",
  amber: "text-amber",
  up: "text-up",
} as const;

export function StatCard({
  label,
  value,
  locale = "en-IN",
  currency,
  change,
  hint,
  spark,
  tone = "mint",
}: StatCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-line bg-surface/60 p-4 transition-colors duration-300 hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
          {label}
        </p>
        {change !== undefined && <ChangePill value={change} />}
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <AnimatedNumber
          value={value}
          locales={locale}
          format={
            currency
              ? {
                  style: "currency",
                  currency,
                  maximumFractionDigits: 0,
                }
              : undefined
          }
          className="font-mono text-[22px] font-semibold leading-none tracking-tight text-white"
        />
        <Sparkline
          data={spark}
          className={cn("h-8 w-20 shrink-0 opacity-80", TONES[tone])}
        />
      </div>
      {hint && <p className="mt-2 text-[11px] text-white/30">{hint}</p>}
    </div>
  );
}
