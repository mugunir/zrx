import { ChangePill, MarketBadge } from "@/components/ui/badge";
import { Sparkline } from "@/components/ui/sparkline";
import { MarketExplorer } from "@/components/app/market-explorer";
import { requireViewer } from "@/lib/auth/viewer";
import { INDICES, spark } from "@/lib/mock/market";
import { getMarketInstruments } from "@/lib/data/markets";
import { getWatchlist } from "@/lib/data/portfolio";
import { cn } from "@/lib/utils";

export const metadata = { title: "Markets" };

const fmt = (v: number, market: string) =>
  new Intl.NumberFormat(
    market === "NSE" || market === "BSE" ? "en-IN" : "en-US",
    { maximumFractionDigits: 2 },
  ).format(v);

export default async function MarketsPage() {
  const viewer = await requireViewer();
  const [instruments, watchlist] = await Promise.all([
    getMarketInstruments(),
    getWatchlist(viewer.player.id),
  ]);

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/70">
          Exchange
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Markets
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          NSE · BSE · NYSE · NASDAQ — one book, two currencies.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {INDICES.map((index) => (
          <div
            key={index.symbol}
            className="rounded-2xl border border-line bg-surface/60 p-4 transition-colors duration-300 hover:border-line-strong"
          >
            <div className="flex items-center justify-between">
              <MarketBadge market={index.market} />
              <ChangePill value={index.changePct} />
            </div>
            <p className="mt-3 text-[12px] text-white/40">{index.name}</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="font-mono text-xl font-semibold tracking-tight text-white">
                {fmt(index.value, index.market)}
              </p>
              <Sparkline
                data={spark(index.symbol, 20, index.changePct / 20)}
                className={cn(
                  "h-7 w-20",
                  index.changePct >= 0 ? "text-up" : "text-down",
                )}
              />
            </div>
          </div>
        ))}
      </div>

      <MarketExplorer
        instruments={instruments}
        watchlist={watchlist.map((w) => w.symbol)}
      />
    </div>
  );
}
