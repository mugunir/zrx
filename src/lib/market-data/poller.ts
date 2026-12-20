import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { candles, fxRates, quotes } from "@/lib/db/schema";
import { matchOpenOrders, processGttOrders, processStopOrders } from "@/lib/trading/engine";
import { processAlerts } from "@/lib/market-data/alerts";
import { fetchYahooQuote } from "./yahoo";

const BATCH_SIZE = 6;
const DEFAULT_LIMIT = 150;

export type PollSummary = {
  instruments: number;
  updated: number;
  failed: number;
  fxUpdated: boolean;
  ordersFilled: number;
  gttTriggered: number;
  stopsTriggered: number;
  alertsTriggered: number;
  durationMs: number;
  errors: string[];
};

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * The active set: instruments worth polling intraday. Only symbols that are
 * held, have a live order, or sit on a watchlist are fetched, which keeps the
 * free data source happy no matter how large the instrument catalog grows.
 */
export async function getActiveInstruments(limit = DEFAULT_LIMIT) {
  const db = getDb();
  const result = await db.execute<{ id: string; symbol: string }>(sql`
    select distinct i.id, i.symbol
    from instruments i
    where i.is_active
      and (
        exists (
          select 1 from positions p
          where p.instrument_id = i.id and p.qty <> 0
        )
        or exists (
          select 1 from orders o
          where o.instrument_id = i.id
            and o.status in ('open', 'partially_filled')
        )
        or exists (
          select 1 from watchlist_items w
          where w.instrument_id = i.id
        )
      )
    order by i.symbol
    limit ${limit}
  `);
  return result.rows;
}

async function pollFxRate() {
  try {
    const fx = await fetchYahooQuote("INR=X", "1d");
    const asOf = new Date();
    const rate = String(fx.price);
    await getDb()
      .insert(fxRates)
      .values({ pair: "USDINR", rate, asOf })
      .onConflictDoUpdate({
        target: fxRates.pair,
        set: { rate, asOf },
      });
    return true;
  } catch {
    return false;
  }
}

/** One poll cycle: refresh quotes + candles for the active set, then FX. */
export async function runPoller(opts: { limit?: number } = {}): Promise<PollSummary> {
  const started = Date.now();
  const db = getDb();
  const active = await getActiveInstruments(opts.limit ?? DEFAULT_LIMIT);

  let updated = 0;
  const errors: string[] = [];

  for (const batch of chunk(active, BATCH_SIZE)) {
    const results = await Promise.allSettled(
      batch.map(async (row) => {
        const quote = await fetchYahooQuote(row.symbol);

        await db
          .insert(quotes)
          .values({
            instrumentId: row.id,
            price: String(quote.price),
            prevClose:
              quote.prevClose == null ? null : String(quote.prevClose),
            changePct:
              quote.changePct == null ? null : String(quote.changePct),
            asOf: quote.asOf,
            polledAt: new Date(),
          })
          .onConflictDoUpdate({
            target: quotes.instrumentId,
            set: {
              price: String(quote.price),
              prevClose:
                quote.prevClose == null ? null : String(quote.prevClose),
              changePct:
                quote.changePct == null ? null : String(quote.changePct),
              asOf: quote.asOf,
              polledAt: new Date(),
            },
          });

        if (quote.candles.length > 0) {
          await db
            .insert(candles)
            .values(
              quote.candles.map((c) => ({
                instrumentId: row.id,
                interval: "5m",
                ts: c.ts,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
                volume: c.volume,
              })),
            )
            .onConflictDoNothing();
        }

        return row.symbol;
      }),
    );

    results.forEach((result, i) => {
      if (result.status === "fulfilled") {
        updated++;
      } else {
        const reason =
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason);
        errors.push(`${batch[i].symbol}: ${reason}`);
      }
    });
  }

  const fxUpdated = await pollFxRate();
  const match = await matchOpenOrders();
  const gtt = await processGttOrders();
  const stops = await processStopOrders();
  const alerts = await processAlerts();

  return {
    instruments: active.length,
    updated,
    failed: active.length - updated,
    fxUpdated,
    ordersFilled: match.filled,
    gttTriggered: gtt.triggered,
    stopsTriggered: stops.triggered,
    alertsTriggered: alerts.triggered,
    durationMs: Date.now() - started,
    errors: [...errors, ...match.errors, ...stops.errors].slice(0, 8),
  };
}
