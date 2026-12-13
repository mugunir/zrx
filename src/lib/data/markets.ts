import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { instruments, quotes } from "@/lib/db/schema";
import type { MarketCode } from "@/lib/markets";

export type TradableInstrument = {
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  price: number;
};

/** Instruments that currently have a price (small active set). */
export async function getTradableInstruments(
  limit = 100,
): Promise<TradableInstrument[]> {
  const rows = await getDb()
    .select({
      symbol: instruments.symbol,
      name: instruments.name,
      market: instruments.marketCode,
      currency: instruments.currency,
      price: quotes.price,
    })
    .from(instruments)
    .innerJoin(quotes, eq(quotes.instrumentId, instruments.id))
    .orderBy(instruments.symbol)
    .limit(limit);

  return rows.map((row) => ({
    ...row,
    market: row.market as MarketCode,
    price: Number(row.price),
  }));
}

export type MarketInstrument = {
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

export async function getMarketInstruments(): Promise<MarketInstrument[]> {
  const db = getDb();

  const [rows, candleRows] = await Promise.all([
    db
      .select({ instrument: instruments, quote: quotes })
      .from(instruments)
      .leftJoin(quotes, eq(quotes.instrumentId, instruments.id))
      .orderBy(instruments.marketCode, instruments.symbol),
    db.execute<{ instrument_id: string; close: string }>(sql`
      select instrument_id, close
      from candles
      where interval = '5m' and ts > now() - interval '3 days'
      order by instrument_id, ts
      limit 5000
    `),
  ]);

  const sparks = new Map<string, number[]>();
  for (const c of candleRows.rows) {
    const arr = sparks.get(c.instrument_id) ?? [];
    arr.push(Number(c.close));
    sparks.set(c.instrument_id, arr);
  }

  return rows.map(({ instrument, quote }) => ({
    id: instrument.id,
    symbol: instrument.symbol,
    name: instrument.name,
    market: instrument.marketCode as MarketCode,
    currency: instrument.currency,
    sector: instrument.sector ?? "Other",
    price: quote ? Number(quote.price) : null,
    changePct: quote?.changePct == null ? null : Number(quote.changePct),
    spark: (sparks.get(instrument.id) ?? []).slice(-28),
  }));
}
