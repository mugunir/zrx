import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MarketBadge } from "@/components/ui/badge";
import { Sparkline } from "@/components/ui/sparkline";
import { spark } from "@/lib/mock/market";
import type { MarketCode } from "@/lib/markets";
import { cn, money, signedPct } from "@/lib/utils";

export type PositionRow = {
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  qty: number;
  avgCost: number;
  ltp: number | null;
  pnl: number | null;
};

export function PositionsTable({ positions }: { positions: PositionRow[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="text-sm font-medium text-white">Positions</h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            Open holdings across all exchanges
          </p>
        </div>
        <Link
          href="/markets"
          className="flex items-center gap-1 text-xs text-mint transition-colors hover:text-white"
        >
          Trade <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-y border-line text-[10px] uppercase tracking-[0.14em] text-white/30">
              <th className="px-5 py-2.5 font-medium">Instrument</th>
              <th className="px-3 py-2.5 font-medium">Market</th>
              <th className="px-3 py-2.5 text-right font-medium">Qty</th>
              <th className="px-3 py-2.5 text-right font-medium">Avg</th>
              <th className="px-3 py-2.5 text-right font-medium">LTP</th>
              <th className="px-3 py-2.5 text-right font-medium">P&amp;L</th>
              <th className="px-3 py-2.5 font-medium">Trend</th>
              <th className="px-5 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {positions.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center">
                  <p className="text-sm text-white/60">No open positions yet</p>
                  <p className="mt-1 text-xs text-white/30">
                    Place your first paper order from the markets tab.
                  </p>
                  <Link
                    href="/markets"
                    className="mt-4 inline-flex items-center gap-1 rounded-full bg-mint px-4 py-1.5 text-xs font-medium text-ink"
                  >
                    Browse markets <ArrowUpRight className="size-3" />
                  </Link>
                </td>
              </tr>
            )}
            {positions.map((position) => {
              const ltp = position.ltp ?? position.avgCost;
              const pnl = position.pnl ?? 0;
              const cost = position.avgCost * position.qty;
              const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
              const up = pnl >= 0;
              return (
                <tr
                  key={position.symbol}
                  className="border-b border-line/60 text-[13px] transition-colors last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="px-5 py-3">
                    <p className="font-mono text-[12px] text-white/90">
                      {position.symbol}
                    </p>
                    <p className="text-[10px] text-white/30">
                      {position.name}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <MarketBadge market={position.market} />
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-white/60">
                    {position.qty}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-white/60">
                    {money(position.avgCost, position.currency)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-white/90">
                    {money(ltp, position.currency)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <p
                      className={cn("font-mono", up ? "text-up" : "text-down")}
                    >
                      {up ? "+" : "-"}
                      {money(Math.abs(pnl), position.currency, {
                        maximumFractionDigits: 0,
                      })}
                    </p>
                    <p
                      className={cn(
                        "font-mono text-[10px]",
                        up ? "text-up/70" : "text-down/70",
                      )}
                    >
                      {signedPct(pnlPct)}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <Sparkline
                      data={spark(position.symbol, 18, pnlPct / 30)}
                      className={cn(
                        "h-6 w-16",
                        up ? "text-up" : "text-down",
                      )}
                    />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      className="rounded-md border border-line px-2.5 py-1 text-[11px] text-white/55 transition-colors hover:border-mint/40 hover:text-mint"
                    >
                      Trade
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
