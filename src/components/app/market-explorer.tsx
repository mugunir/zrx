"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Search, Star } from "lucide-react";
import { ChangePill, MarketBadge } from "@/components/ui/badge";
import { Sparkline } from "@/components/ui/sparkline";
import { OrderTicket } from "@/components/app/order-ticket";
import { toggleWatchlistAction } from "@/app/actions/trade";
import { spark } from "@/lib/mock/market";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import type { MarketCode } from "@/lib/markets";
import { cn, money } from "@/lib/utils";

const TABS: (MarketCode | "ALL")[] = ["ALL", "NSE", "BSE", "NYSE", "NASDAQ"];

export type ExplorerInstrument = {
  id: string;
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  sector: string;
  price: number | null;
  changePct: number | null;
  spark: number[];
};

function WatchStar({
  instrumentId,
  watching,
}: {
  instrumentId: string;
  watching: boolean;
}) {
  const [on, setOn] = useState(watching);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={on ? "Remove from watchlist" : "Add to watchlist"}
      onClick={() =>
        startTransition(async () => {
          const result = await toggleWatchlistAction(instrumentId);
          if (result.ok) setOn(result.watching ?? !on);
        })
      }
      className={cn(
        "flex size-7 items-center justify-center rounded-md transition-colors disabled:opacity-40",
        on ? "text-amber" : "text-white/20 hover:text-white/60",
      )}
    >
      <Star className={cn("size-3.5", on && "fill-amber")} />
    </button>
  );
}

export function MarketExplorer({
  instruments,
  watchlist,
}: {
  instruments: ExplorerInstrument[];
  watchlist: string[];
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(50);
  const [ticket, setTicket] = useState<ExplorerInstrument | null>(null);
  const { quotes: liveQuotes, status: streamStatus } = useLiveQuotes();

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return instruments.filter(
      (i) =>
        (tab === "ALL" || i.market === tab) &&
        (!q ||
          i.symbol.toLowerCase().includes(q) ||
          i.name.toLowerCase().includes(q) ||
          i.sector.toLowerCase().includes(q)),
    );
  }, [instruments, tab, query]);

  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex gap-1 rounded-lg border border-line bg-black/20 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setVisible(50);
              }}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[10px] transition-colors",
                t === tab
                  ? "bg-white/[0.08] text-white"
                  : "text-white/35 hover:text-white/70",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-md border border-line px-2 py-1.5 text-[9px] font-medium uppercase tracking-wider text-white/40">
            <span
              className={cn(
                "size-1.5 rounded-full",
                streamStatus === "live"
                  ? "animate-pulse-dot bg-up"
                  : streamStatus === "connecting"
                    ? "bg-amber"
                    : "bg-down",
              )}
            />
            {streamStatus === "live" ? "live tape" : streamStatus}
          </span>
          <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 text-white/30 transition-colors focus-within:border-mint/30 sm:min-w-[210px] sm:flex-none">
            <Search className="size-3.5" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(50);
              }}
              placeholder="Search instruments…"
              className="h-full w-full bg-transparent text-xs text-white/80 outline-none placeholder:text-white/30"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-y border-line text-[10px] uppercase tracking-[0.14em] text-white/30">
              <th className="px-5 py-2.5 font-medium">Instrument</th>
              <th className="px-3 py-2.5 font-medium">Market</th>
              <th className="px-3 py-2.5 text-right font-medium">Price</th>
              <th className="px-3 py-2.5 text-right font-medium">Day</th>
              <th className="px-3 py-2.5 font-medium">Trend</th>
              <th className="px-5 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, visible).map((row) => {
              const live = liveQuotes[row.symbol];
              const price = live?.price ?? row.price;
              const changePct = live?.changePct ?? row.changePct;
              const base =
                row.spark.length > 1
                  ? row.spark
                  : spark(row.symbol, 20, (changePct ?? 0) / 25);
              const trend = live ? [...base.slice(-27), live.price] : base;
              return (
                <tr
                  key={row.symbol}
                  className="border-b border-line/60 text-[13px] transition-colors last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="px-5 py-3">
                    <Link
                      href={`/markets/${encodeURIComponent(row.symbol)}`}
                      className="font-mono text-[12px] text-white/90 transition-colors hover:text-mint"
                    >
                      {row.symbol}
                    </Link>
                    <p className="text-[10px] text-white/30">
                      {row.name} · {row.sector}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <MarketBadge market={row.market} />
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-white/90">
                    {price == null ? "—" : money(price, row.currency)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {changePct == null ? (
                      <span className="text-[11px] text-white/25">
                        no quote
                      </span>
                    ) : (
                      <ChangePill value={changePct} />
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <Sparkline
                      data={trend}
                      className={cn(
                        "h-6 w-16",
                        (changePct ?? 0) >= 0 ? "text-up" : "text-down",
                      )}
                    />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <WatchStar
                        instrumentId={row.id}
                        watching={watchlist.includes(row.symbol)}
                      />
                      <button
                        type="button"
                        onClick={() => setTicket({ ...row, price })}
                        disabled={price == null}
                        className="rounded-md border border-line px-2.5 py-1 text-[11px] text-white/55 transition-colors hover:border-mint/40 hover:text-mint disabled:opacity-40"
                      >
                        Buy
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[10px] text-white/25">
        <span>
          {rows.length} instruments · live quotes · NSE/BSE 09:15–15:30 IST ·
          NYSE/NASDAQ 09:30–16:00 ET
        </span>
        {rows.length > visible && (
          <button
            type="button"
            onClick={() => setVisible((v) => v + 50)}
            className="rounded-md border border-line px-2.5 py-1 text-[10px] text-white/50 transition-colors hover:border-mint/40 hover:text-mint"
          >
            Show more ({rows.length - visible} remaining)
          </button>
        )}
      </div>

      {ticket && (
        <OrderTicket instrument={ticket} onClose={() => setTicket(null)} />
      )}
    </div>
  );
}
