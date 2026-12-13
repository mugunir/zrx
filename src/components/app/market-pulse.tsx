import { MarketBadge, ChangePill } from "@/components/ui/badge";
import { Sparkline } from "@/components/ui/sparkline";
import { INDICES, spark } from "@/lib/mock/market";
import { cn } from "@/lib/utils";

export function MarketPulse() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-surface/60 p-5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
          Market pulse
        </p>
        <span className="flex items-center gap-1.5 rounded-full border border-mint/20 bg-mint/[0.05] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-mint">
          <span className="size-1 animate-pulse-dot rounded-full bg-mint" />
          live
        </span>
      </div>

      <div className="mt-3 flex-1 space-y-1">
        {INDICES.map((index) => (
          <div
            key={index.symbol}
            className="flex items-center gap-3 rounded-xl px-1.5 py-2.5 transition-colors hover:bg-white/[0.03]"
          >
            <MarketBadge market={index.market} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-white/85">
                {index.name}
              </p>
              <p className="font-mono text-[11px] text-white/35">
                {new Intl.NumberFormat(
                  index.market === "NSE" || index.market === "BSE"
                    ? "en-IN"
                    : "en-US",
                  { maximumFractionDigits: 2 },
                ).format(index.value)}
              </p>
            </div>
            <Sparkline
              data={spark(index.symbol, 20, index.changePct / 20)}
              className={cn(
                "h-6 w-14",
                index.changePct >= 0 ? "text-up" : "text-down",
              )}
            />
            <ChangePill value={index.changePct} className="w-[74px] justify-center" />
          </div>
        ))}
      </div>

      <p className="mt-3 border-t border-line pt-3 text-[10px] text-white/25">
        4 exchanges · INR + USD wallets · FX at 84.20
      </p>
    </div>
  );
}
