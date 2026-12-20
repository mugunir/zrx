import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { instruments, quotes, watchlistItems, watchlists } from "@/lib/db/schema";
import type { MarketCode } from "@/lib/markets";

export type WatchItemView = {
  id: string;
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  price: number | null;
  changePct: number | null;
};

export type WatchListView = {
  id: string;
  name: string;
  items: WatchItemView[];
};

export async function getWatchlists(playerId: string): Promise<WatchListView[]> {
  const db = getDb();

  const lists = await db
    .select()
    .from(watchlists)
    .where(eq(watchlists.playerId, playerId))
    .orderBy(watchlists.createdAt);

  if (lists.length === 0) return [];

  const itemRows = await db
    .select({ item: watchlistItems, instrument: instruments, quote: quotes })
    .from(watchlistItems)
    .innerJoin(instruments, eq(instruments.id, watchlistItems.instrumentId))
    .leftJoin(quotes, eq(quotes.instrumentId, instruments.id))
    .where(
      inArray(
        watchlistItems.watchlistId,
        lists.map((l) => l.id),
      ),
    )
    .orderBy(watchlistItems.sortOrder, instruments.symbol);

  return lists.map((list) => ({
    id: list.id,
    name: list.name,
    items: itemRows
      .filter(({ item }) => item.watchlistId === list.id)
      .map(({ instrument, quote }) => ({
        id: instrument.id,
        symbol: instrument.symbol,
        name: instrument.name,
        market: instrument.marketCode as MarketCode,
        currency: instrument.currency,
        price: quote ? Number(quote.price) : null,
        changePct:
          quote?.changePct == null ? null : Number(quote.changePct),
      })),
  }));
}
