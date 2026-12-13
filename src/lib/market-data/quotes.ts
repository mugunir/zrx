import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { quotes } from "@/lib/db/schema";
import { fetchYahooQuote } from "./yahoo";

export const MAX_QUOTE_AGE_MS = 30 * 60 * 1000;

export function isQuoteFresh(polledAt: Date) {
  return Date.now() - polledAt.getTime() <= MAX_QUOTE_AGE_MS;
}

/** Fetch one symbol from the provider and upsert its quote. */
export async function refreshQuote(instrument: {
  id: string;
  symbol: string;
}) {
  const live = await fetchYahooQuote(instrument.symbol);
  const polledAt = new Date();
  const values = {
    instrumentId: instrument.id,
    price: String(live.price),
    prevClose: live.prevClose == null ? null : String(live.prevClose),
    changePct: live.changePct == null ? null : String(live.changePct),
    asOf: live.asOf,
    polledAt,
  };

  await getDb()
    .insert(quotes)
    .values(values)
    .onConflictDoUpdate({
      target: quotes.instrumentId,
      set: {
        price: values.price,
        prevClose: values.prevClose,
        changePct: values.changePct,
        asOf: values.asOf,
        polledAt: values.polledAt,
      },
    });

  return values;
}

/**
 * A fresh quote for an instrument, fetched on demand if missing or stale.
 * Returns null when the provider can't supply a price.
 */
export async function getOrRefreshQuote(instrument: {
  id: string;
  symbol: string;
}) {
  const [existing] = await getDb()
    .select()
    .from(quotes)
    .where(eq(quotes.instrumentId, instrument.id))
    .limit(1);

  if (existing && isQuoteFresh(existing.polledAt)) return existing;

  try {
    return await refreshQuote(instrument);
  } catch {
    return null;
  }
}
