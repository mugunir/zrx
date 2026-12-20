"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, Plus, Search, Star, Trash2, X } from "lucide-react";
import {
  addToWatchlistAction,
  createWatchlistAction,
  deleteWatchlistAction,
  removeFromWatchlistAction,
  reorderWatchlistAction,
} from "@/app/actions/watchlists";
import { ChangePill, MarketBadge } from "@/components/ui/badge";
import type { WatchListView } from "@/lib/data/watchlists";
import { cn, money } from "@/lib/utils";

type SearchHit = {
  id: string;
  symbol: string;
  name: string;
  market: "NSE" | "BSE" | "NYSE" | "NASDAQ";
};

export function WatchlistManager({ lists }: { lists: WatchListView[] }) {
  const router = useRouter();
  const [activeId, setActiveId] = useState(lists[0]?.id ?? null);
  const [newList, setNewList] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const active = lists.find((l) => l.id === activeId) ?? lists[0] ?? null;

  function run(fn: () => Promise<unknown>) {
    startTransition(async () => {
      await fn();
      router.refresh();
    });
  }

  async function search(value: string) {
    setQuery(value);
    if (value.trim().length === 0) {
      setHits([]);
      return;
    }
    const res = await fetch(`/api/search?q=${encodeURIComponent(value)}`);
    if (res.ok) {
      const data = (await res.json()) as { instruments: SearchHit[] };
      setHits(data.instruments ?? []);
    }
  }

  function onDrop(targetId: string) {
    if (!active || !dragId || dragId === targetId) return;
    const ids = active.items.map((i) => i.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    run(() => reorderWatchlistAction(active.id, ids));
    setDragId(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {lists.map((list) => (
          <button
            key={list.id}
            type="button"
            onClick={() => setActiveId(list.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] transition-colors",
              active?.id === list.id
                ? "border-mint/40 bg-mint/[0.07] text-mint"
                : "border-line text-white/40 hover:text-white/70",
            )}
          >
            {list.name}{" "}
            <span className="text-white/25">{list.items.length}</span>
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1.5">
          <input
            value={newList}
            onChange={(e) => setNewList(e.target.value)}
            placeholder="New list…"
            className="h-7 w-28 rounded-md border border-line bg-white/[0.02] px-2 text-[11px] text-white outline-none placeholder:text-white/25 focus:border-mint/40"
          />
          <button
            type="button"
            disabled={pending || !newList.trim()}
            onClick={() =>
              run(async () => {
                await createWatchlistAction(newList);
                setNewList("");
              })
            }
            className="flex h-7 items-center gap-1 rounded-md border border-dashed border-line px-2 text-[10px] text-white/40 transition-colors hover:border-mint/40 hover:text-mint disabled:opacity-40"
          >
            <Plus className="size-3" /> Add
          </button>
        </div>
      </div>

      {active ? (
        <div className="rounded-2xl border border-line bg-surface/60">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <Star className="size-3.5 fill-amber text-amber" />
              {active.name}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 min-w-0 items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 text-white/30 transition-colors focus-within:border-mint/30">
                <Search className="size-3.5" />
                <input
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Add symbol…"
                  className="h-full w-32 bg-transparent text-xs text-white/80 outline-none placeholder:text-white/30 sm:w-44"
                />
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deleteWatchlistAction(active.id))}
                aria-label="Delete list"
                className="flex size-8 items-center justify-center rounded-lg border border-line text-white/30 transition-colors hover:border-down/40 hover:text-down disabled:opacity-40"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>

          {hits.length > 0 && (
            <div className="border-b border-line bg-black/20 p-1.5">
              {hits.slice(0, 5).map((hit) => (
                <button
                  key={hit.id}
                  type="button"
                  onClick={() => {
                    run(() => addToWatchlistAction(active.id, hit.id));
                    setHits([]);
                    setQuery("");
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-white/60 transition-colors hover:bg-white/[0.05]"
                >
                  <span className="font-mono">{hit.symbol}</span>
                  <span className="min-w-0 flex-1 truncate text-[10px] text-white/30">
                    {hit.name}
                  </span>
                  <Plus className="size-3 text-mint" />
                </button>
              ))}
            </div>
          )}

          <div>
            {active.items.length === 0 && (
              <p className="px-5 py-10 text-center text-xs text-white/30">
                Empty list. Search a symbol above to add it.
              </p>
            )}
            {active.items.map((item) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDrop(item.id)}
                className={cn(
                  "group flex items-center gap-3 border-b border-line/60 px-4 py-2.5 transition-colors last:border-0 hover:bg-white/[0.02]",
                  dragId === item.id && "opacity-40",
                )}
              >
                <GripVertical className="size-3.5 cursor-grab text-white/15 group-hover:text-white/35" />
                <MarketBadge market={item.market} />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[12px] text-white/85">
                    {item.symbol}
                  </p>
                  <p className="truncate text-[10px] text-white/30">
                    {item.name}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-white/60">
                  {item.price == null ? "—" : money(item.price, item.currency)}
                </span>
                {item.changePct != null && (
                  <ChangePill value={item.changePct} />
                )}
                <button
                  type="button"
                  onClick={() =>
                    run(() => removeFromWatchlistAction(active.id, item.id))
                  }
                  aria-label={`Remove ${item.symbol}`}
                  className="flex size-6 items-center justify-center rounded-md text-white/20 transition-colors hover:bg-down/10 hover:text-down"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface/60 px-5 py-12 text-center text-xs text-white/30">
          No watchlists yet. Create one above.
        </div>
      )}
    </div>
  );
}
