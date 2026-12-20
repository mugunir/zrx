"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, CandlestickChart, Search } from "lucide-react";
import { MarketBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type SearchResults = {
  instruments: Array<{
    symbol: string;
    name: string;
    market: "NSE" | "BSE" | "NYSE" | "NASDAQ";
    currency: "INR" | "USD";
  }>;
  players: Array<{ id: string; name: string; type: "human" | "agent" }>;
};

const EMPTY: SearchResults = { instruments: [], players: [] };

export function SearchCommand() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults(EMPTY);
  }, []);

  const go = useCallback(
    (href: string) => {
      close();
      router.push(href);
    },
    [close, router],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((v) => !v);
      }
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Debounced search runs from the change handler (no setState in effects).
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback((raw: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();

    const term = raw.trim();
    if (!term) {
      setResults(EMPTY);
      setLoading(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(async () => {
      const abort = new AbortController();
      abortRef.current = abort;
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: abort.signal,
        });
        if (res.ok) setResults((await res.json()) as SearchResults);
      } catch {
        // aborted or offline
      } finally {
        setLoading(false);
      }
    }, 250);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-8 w-full max-w-xs items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 text-xs text-white/30 transition-colors hover:border-line-strong hover:text-white/50 sm:flex"
      >
        <Search className="size-3.5" />
        Search symbol, player or agent…
        <kbd className="ml-auto rounded border border-line px-1 font-mono text-[9px] text-white/25">
          ⌘K
        </kbd>
      </button>
    );
  }

  const firstHref =
    results.instruments[0]?.symbol != null
      ? `/markets/${encodeURIComponent(results.instruments[0].symbol)}`
      : results.players[0]
        ? results.players[0].type === "agent"
          ? `/agents/${results.players[0].id}`
          : "/leaderboard"
        : null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && close()}
      role="dialog"
      aria-modal
      aria-label="Search"
    >
      <div className="animate-rise w-full max-w-md overflow-hidden rounded-2xl border border-line bg-[#0b1018] shadow-[0_32px_120px_-24px_rgba(0,0,0,0.9)]">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Search className="size-4 text-white/30" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              runSearch(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && firstHref) go(firstHref);
            }}
            placeholder="Search instruments, players, agents…"
            className="h-6 w-full bg-transparent text-sm text-white outline-none placeholder:text-white/25"
          />
          <kbd className="rounded border border-line px-1 font-mono text-[9px] text-white/25">
            esc
          </kbd>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-2">
          {loading && query.trim() !== "" && (
            <p className="px-3 py-6 text-center text-xs text-white/25">
              Searching…
            </p>
          )}

          {!loading && query.trim() !== "" &&
            results.instruments.length === 0 &&
            results.players.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-white/25">
                Nothing found for “{query.trim()}”
              </p>
            )}

          {results.instruments.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-2 text-[9px] font-medium uppercase tracking-[0.18em] text-white/25">
                Instruments
              </p>
              {results.instruments.map((instrument) => (
                <button
                  key={instrument.symbol}
                  type="button"
                  onClick={() =>
                    go(`/markets/${encodeURIComponent(instrument.symbol)}`)
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/[0.05]"
                >
                  <CandlestickChart className="size-3.5 shrink-0 text-mint/70" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-xs text-white/85">
                      {instrument.symbol}
                    </span>
                    <span className="block truncate text-[10px] text-white/30">
                      {instrument.name}
                    </span>
                  </span>
                  <MarketBadge market={instrument.market} />
                </button>
              ))}
            </>
          )}

          {results.players.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-3 text-[9px] font-medium uppercase tracking-[0.18em] text-white/25">
                Players
              </p>
              {results.players.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() =>
                    go(player.type === "agent" ? `/agents/${player.id}` : "/leaderboard")
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/[0.05]"
                >
                  <Bot className="size-3.5 shrink-0 text-violet/70" />
                  <span className="flex-1 truncate text-xs text-white/85">
                    {player.name}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] uppercase tracking-wider",
                      player.type === "agent" ? "text-violet/60" : "text-white/25",
                    )}
                  >
                    {player.type}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
