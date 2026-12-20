import { cache } from "react";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import type { MarketCode } from "@/lib/markets";
import {
  accounts,
  fxRates,
  gttOrders,
  instruments,
  orders,
  players,
  portfolioSnapshots,
  quotes,
  watchlistItems,
  watchlists,
} from "@/lib/db/schema";
import { getPortfolio } from "@/lib/trading/engine";

/** Dedupes the portfolio query between layout and page in one request. */
export const getCachedPortfolio = cache(getPortfolio);

export async function getFxRate() {
  const [row] = await getDb()
    .select()
    .from(fxRates)
    .orderBy(desc(fxRates.asOf))
    .limit(1);
  return row ? Number(row.rate) : 84.2;
}

export function toInr(
  value: number,
  currency: "INR" | "USD",
  fx: number,
) {
  return currency === "INR" ? value : value * fx;
}

export async function getDashboardData(playerId: string) {
  const db = getDb();

  const [portfolio, fx, openOrderRows, watchlist, activity, equitySeries, gttRows] =
    await Promise.all([
      getCachedPortfolio(playerId),
      getFxRate(),
      db
        .select({ order: orders, instrument: instruments })
        .from(orders)
        .innerJoin(accounts, eq(accounts.id, orders.accountId))
        .innerJoin(instruments, eq(instruments.id, orders.instrumentId))
        .where(
          and(
            eq(accounts.playerId, playerId),
            inArray(orders.status, ["open", "partially_filled"]),
          ),
        )
        .orderBy(desc(orders.createdAt))
        .limit(6),
      getWatchlist(playerId),
      getAgentActivity(playerId),
      getEquitySeries(playerId),
      db
        .select({ gtt: gttOrders, instrument: instruments })
        .from(gttOrders)
        .innerJoin(accounts, eq(accounts.id, gttOrders.accountId))
        .innerJoin(instruments, eq(instruments.id, gttOrders.instrumentId))
        .where(
          and(
            eq(accounts.playerId, playerId),
            inArray(gttOrders.status, [
              "active",
              "triggered",
              "rejected",
            ]),
          ),
        )
        .orderBy(desc(gttOrders.createdAt))
        .limit(6),
    ]);

  const cashInr =
    portfolio.accounts.find((a) => a.currency === "INR")?.cash ?? 0;
  const cashUsd =
    portfolio.accounts.find((a) => a.currency === "USD")?.cash ?? 0;

  const investedInr = portfolio.positions.reduce(
    (sum, p) => sum + toInr(p.marketValue ?? 0, p.currency, fx),
    0,
  );
  const equityInr = cashInr + cashUsd * fx + investedInr;
  const dayPnlInr = portfolio.positions.reduce(
    (sum, p) => sum + (p.dayPnl == null ? 0 : toInr(p.dayPnl, p.currency, fx)),
    0,
  );
  const dayPct =
    equityInr - dayPnlInr > 0
      ? (dayPnlInr / (equityInr - dayPnlInr)) * 100
      : 0;

  return {
    fx,
    equityInr,
    dayPnlInr,
    dayPct,
    cashInr,
    cashUsd,
    positions: portfolio.positions,
    openOrders: openOrderRows.map(({ order, instrument }) => ({
      id: order.id,
      side: order.side,
      symbol: instrument.symbol,
      qty: Number(order.qty),
      type: order.type,
      limit: order.limitPrice ? Number(order.limitPrice) : null,
      currency: instrument.currency,
      status: order.status,
      placed: order.createdAt.toISOString(),
    })),
    watchlist,
    activity,
    equitySeries,
    gtts: gttRows.map(({ gtt, instrument }) => ({
      id: gtt.id,
      symbol: instrument.symbol,
      side: gtt.side,
      qty: Number(gtt.qty),
      triggerPrice: Number(gtt.triggerPrice),
      direction: gtt.triggerDirection,
      orderType: gtt.orderType === "limit" ? ("limit" as const) : ("market" as const),
      limitPrice: gtt.limitPrice ? Number(gtt.limitPrice) : null,
      status: gtt.status,
      currency: instrument.currency,
      error: gtt.lastError,
    })),
  };
}

export async function getWatchlist(playerId: string) {
  const db = getDb();
  const [list] = await db
    .select()
    .from(watchlists)
    .where(eq(watchlists.playerId, playerId))
    .limit(1);
  if (!list) return [];

  return db
    .select({
      symbol: instruments.symbol,
      name: instruments.name,
      market: instruments.marketCode,
      currency: instruments.currency,
      price: quotes.price,
      changePct: quotes.changePct,
    })
    .from(watchlistItems)
    .innerJoin(instruments, eq(instruments.id, watchlistItems.instrumentId))
    .leftJoin(quotes, eq(quotes.instrumentId, instruments.id))
    .where(eq(watchlistItems.watchlistId, list.id))
    .orderBy(instruments.symbol)
    .then((rows) =>
      rows.map((row) => ({ ...row, market: row.market as MarketCode })),
    );
}

export async function getAgentActivity(playerId: string) {
  const db = getDb();
  const [me] = await db
    .select({ ownerUserId: players.ownerUserId })
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);
  if (!me) return [];

  const rows = await db
    .select({
      order: orders,
      instrument: instruments,
      agentName: players.name,
    })
    .from(orders)
    .innerJoin(accounts, eq(accounts.id, orders.accountId))
    .innerJoin(players, eq(players.id, accounts.playerId))
    .innerJoin(instruments, eq(instruments.id, orders.instrumentId))
    .where(
      and(
        eq(players.ownerUserId, me.ownerUserId),
        eq(players.type, "agent"),
      ),
    )
    .orderBy(desc(orders.createdAt))
    .limit(6);

  return rows.map(({ order, instrument, agentName }) => ({
    id: order.id,
    agent: agentName,
    action:
      order.status === "filled"
        ? order.side === "buy"
          ? "Bought"
          : "Sold"
        : order.side === "buy"
          ? "Limit buy"
          : "Limit sell",
    detail: `${Number(order.filledQty) || Number(order.qty)} ${instrument.symbol}${
      order.avgFillPrice
        ? ` @ ${instrument.currency === "INR" ? "₹" : "$"}${Number(order.avgFillPrice).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
        : order.limitPrice
          ? ` @ limit ${Number(order.limitPrice)}`
          : ""
    }`,
    time: order.createdAt.toISOString(),
    tone: (order.side === "buy" ? "up" : "down") as "up" | "down" | "neutral",
  }));
}

export async function getEquitySeries(playerId: string) {
  const db = getDb();
  const rows = await db
    .select({ equity: portfolioSnapshots.equity })
    .from(portfolioSnapshots)
    .innerJoin(accounts, eq(accounts.id, portfolioSnapshots.accountId))
    .where(
      and(eq(accounts.playerId, playerId), eq(accounts.currency, "INR")),
    )
    .orderBy(portfolioSnapshots.ts)
    .limit(200);
  return rows.map((r) => Number(r.equity));
}
