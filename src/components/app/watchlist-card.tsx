import Link from "next/link";
import { Star } from "lucide-react";
import { ChangePill, MarketBadge } from "@/components/ui/badge";
import type { MarketCode } from "@/lib/markets";
import { money } from "@/lib/utils";

export type WatchlistRow = {
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  price: string | null;
  changePct: string | null;
};

export function WatchlistCard({ items }: { items: WatchlistRow[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
            <Star className="size-3.5 fill-amber text-amber" />
            Watchlist
          </h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            Keeps these symbols polling
          </p>
        </div>
        <Link
          href="/markets"
          className="text-[11px] text-mint/80 transition-colors hover:text-mint"
        >
          Add symbols →
        </Link>
      </div>

      <div className="divide-y divide-line/60 border-t border-line">
        {items.length === 0 && (
          <div className="px-5 py-8 text-center text-xs text-white/30">
            Nothing watched yet. Star an instrument in Markets.
          </div>
        )}
        {items.slice(0, 6).map((item) => (
          <div
            key={item.symbol}
            className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-white/[0.02]"
          >
            <MarketBadge market={item.market} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[12px] text-white/85">
                {item.symbol}
              </p>
              <p className="truncate text-[10px] text-white/30">{item.name}</p>
            </div>
            <span className="font-mono text-[11px] text-white/60">
              {item.price == null
                ? "—"
                : money(Number(item.price), item.currency)}
            </span>
            {item.changePct != null && (
              <ChangePill value={Number(item.changePct)} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
