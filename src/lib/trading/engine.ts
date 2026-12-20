import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { isTradingNow, type MarketCode } from "@/lib/markets";
import { getOrRefreshQuote } from "@/lib/market-data/quotes";
import {
  accounts,
  cashLedger,
  fills,
  gttOrders,
  instruments,
  orders,
  positions,
  quotes,
} from "@/lib/db/schema";

export class TradeError extends Error {}

type Db = ReturnType<typeof getDb>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export type OrderSide = "buy" | "sell";
export type OrderKind = "market" | "limit" | "sl" | "sl_m";

export type PlaceOrderInput = {
  playerId: string;
  symbol: string;
  side: OrderSide;
  qty: number;
  type: OrderKind;
  limitPrice?: number;
  triggerPrice?: number;
};

export type OrderResult = {
  orderId: string;
  symbol: string;
  side: OrderSide;
  status: "filled" | "partially_filled" | "open";
  qty: number;
  filledQty: number;
  avgFillPrice: number | null;
};

export async function placeOrder(
  input: PlaceOrderInput,
): Promise<OrderResult> {
  if (!Number.isFinite(input.qty) || input.qty <= 0) {
    throw new TradeError("Quantity must be positive");
  }
  const qty = Math.round(input.qty * 10000) / 10000;

  const isStop = input.type === "sl" || input.type === "sl_m";
  if (isStop) {
    if (!input.triggerPrice || input.triggerPrice <= 0) {
      throw new TradeError("A trigger price is required for stop orders");
    }
    if (input.type === "sl" && (!input.limitPrice || input.limitPrice <= 0)) {
      throw new TradeError("A limit price is required for SL orders");
    }
  } else if (
    input.type === "limit" &&
    (!input.limitPrice || input.limitPrice <= 0)
  ) {
    throw new TradeError("A positive limit price is required for limit orders");
  }

  const db = getDb();

  const [row] = await db
    .select({ instrument: instruments })
    .from(instruments)
    .where(eq(instruments.symbol, input.symbol.toUpperCase()))
    .limit(1);

  if (!row) {
    throw new TradeError(`Unknown instrument: ${input.symbol}`);
  }
  const instrument = row.instrument;

  // Priced on demand if this symbol isn't in the polled active set.
  const quote = await getOrRefreshQuote(instrument);
  if (!quote) {
    throw new TradeError("No price available for this instrument right now");
  }

  const marketPrice = Number(quote.price);
  const tradingNow = isTradingNow(
    instrument.marketCode as MarketCode,
    quote.asOf,
  );

  if (input.type === "market" && !tradingNow) {
    throw new TradeError(
      "Market is closed - limit orders will rest until the session opens",
    );
  }

  const [account] = await db
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.playerId, input.playerId),
        eq(accounts.currency, instrument.currency),
      ),
    )
    .limit(1);

  if (!account) {
    throw new TradeError(`No ${instrument.currency} account for this player`);
  }

  const marketable =
    !isStop &&
    tradingNow &&
    (input.type === "market" ||
      (input.side === "buy"
        ? input.limitPrice! >= marketPrice
        : input.limitPrice! <= marketPrice));

  return db.transaction(async (tx) => {
    // Serialize concurrent orders on this account.
    const [locked] = await tx
      .select()
      .from(accounts)
      .where(eq(accounts.id, account.id))
      .for("update");
    if (!locked) throw new TradeError("Account not found");

    if (!marketable) {
      const [resting] = await tx
        .insert(orders)
        .values({
          accountId: locked.id,
          instrumentId: instrument.id,
          side: input.side,
          type: input.type,
          qty: String(qty),
          limitPrice:
            input.limitPrice == null ? null : String(input.limitPrice),
          triggerPrice:
            input.triggerPrice == null ? null : String(input.triggerPrice),
          status: "open",
        })
        .returning();

      return {
        orderId: resting.id,
        symbol: instrument.symbol,
        side: input.side,
        status: "open" as const,
        qty,
        filledQty: 0,
        avgFillPrice: null,
      };
    }

    const filled = await fillWithin(tx, {
      account: locked,
      instrumentId: instrument.id,
      side: input.side,
      qty,
      price: marketPrice,
      limitPrice: input.limitPrice ?? null,
      type: input.type,
    });

    return { ...filled, symbol: instrument.symbol };
  });
}

/** Max units a resting order can fill per poll tick (paper liquidity). */
const MAX_FILL_QTY = 500;

/** Shared fill logic; assumes the account row is locked by the caller. */
async function fillWithin(
  tx: Tx,
  args: {
    account: typeof accounts.$inferSelect;
    instrumentId: string;
    side: OrderSide;
    qty: number;
    price: number;
    limitPrice: number | null;
    type: OrderKind;
    existingOrderId?: string;
    /** Cap this fill (resting orders fill over several ticks). */
    maxQty?: number;
  },
) {
  const { account, instrumentId, side, price } = args;
  const fillQty = args.maxQty ? Math.min(args.qty, args.maxQty) : args.qty;
  const notional = Math.round(fillQty * price * 100) / 100;

  // Lock the position row up front so concurrent fills serialize.
  const [position] = await tx
    .select()
    .from(positions)
    .where(
      and(
        eq(positions.accountId, account.id),
        eq(positions.instrumentId, instrumentId),
      ),
    )
    .for("update");

  if (side === "buy") {
    if (Number(account.cashBalance) < notional) {
      throw new TradeError("Insufficient cash");
    }
    await tx
      .update(accounts)
      .set({ cashBalance: sql`${accounts.cashBalance} - ${notional}` })
      .where(eq(accounts.id, account.id));
  } else {
    // Selling always credits proceeds; going beyond your holdings opens
    // (or extends) a short position.
    await tx
      .update(accounts)
      .set({ cashBalance: sql`${accounts.cashBalance} + ${notional}` })
      .where(eq(accounts.id, account.id));
  }

  const oldQty = Number(position?.qty ?? 0);
  const oldAvg = Number(position?.avgCost ?? 0);
  const trade = side === "buy" ? fillQty : -fillQty;
  const newQty = Math.round((oldQty + trade) * 10000) / 10000;

  if (newQty === 0) {
    await tx
      .delete(positions)
      .where(
        and(
          eq(positions.accountId, account.id),
          eq(positions.instrumentId, instrumentId),
        ),
      );
  } else {
    let newAvg: number;
    if (oldQty === 0) {
      newAvg = price;
    } else if (Math.sign(oldQty) === Math.sign(newQty)) {
      // Same side: adding averages the cost, reducing keeps it.
      newAvg =
        Math.sign(trade) === Math.sign(oldQty)
          ? (Math.abs(oldQty) * oldAvg + fillQty * price) / Math.abs(newQty)
          : oldAvg;
    } else {
      // Flipped from long to short (or vice versa): new basis is the fill.
      newAvg = price;
    }

    if (position) {
      await tx
        .update(positions)
        .set({
          qty: String(newQty),
          avgCost: newAvg.toFixed(4),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(positions.accountId, account.id),
            eq(positions.instrumentId, instrumentId),
          ),
        );
    } else {
      await tx.insert(positions).values({
        accountId: account.id,
        instrumentId,
        qty: String(newQty),
        avgCost: newAvg.toFixed(4),
      });
    }
  }

  let orderId = args.existingOrderId;
  let complete = true;
  if (orderId) {
    const [row] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId));
    const prevFilled = Number(row.filledQty);
    const newFilled = Math.round((prevFilled + fillQty) * 10000) / 10000;
    complete = newFilled >= Number(row.qty) - 0.0001;
    const avg =
      prevFilled > 0 && row.avgFillPrice
        ? (Number(row.avgFillPrice) * prevFilled + price * fillQty) / newFilled
        : price;
    await tx
      .update(orders)
      .set({
        status: complete ? "filled" : "partially_filled",
        filledQty: String(newFilled),
        avgFillPrice: avg.toFixed(4),
        filledAt: complete ? new Date() : null,
      })
      .where(eq(orders.id, orderId));
  } else {
    const [created] = await tx
      .insert(orders)
      .values({
        accountId: account.id,
        instrumentId,
        side,
        type: args.type,
        qty: String(fillQty),
        limitPrice:
          args.limitPrice == null ? null : String(args.limitPrice),
        status: "filled",
        filledQty: String(fillQty),
        avgFillPrice: price.toFixed(4),
        filledAt: new Date(),
      })
      .returning();
    orderId = created.id;
  }

  await tx.insert(fills).values({
    orderId,
    qty: String(fillQty),
    price: price.toFixed(4),
  });

  await tx.insert(cashLedger).values({
    accountId: account.id,
    delta: (side === "buy" ? -notional : notional).toFixed(2),
    reason: "trade",
    refId: orderId,
  });

  return {
    orderId,
    side,
    status: complete ? ("filled" as const) : ("partially_filled" as const),
    qty: args.qty,
    filledQty: fillQty,
    avgFillPrice: price,
  };
}

/**
 * Fill crossed limit orders against the latest quotes. Called by the poller
 * after every quote refresh (and safe to call repeatedly).
 */
export async function matchOpenOrders(limit = 200) {
  const db = getDb();

  const rows = await db
    .select({ order: orders, quote: quotes, instrument: instruments })
    .from(orders)
    .innerJoin(quotes, eq(quotes.instrumentId, orders.instrumentId))
    .innerJoin(instruments, eq(instruments.id, orders.instrumentId))
    .where(
      and(
        inArray(orders.status, ["open", "partially_filled"]),
        eq(orders.type, "limit"),
      ),
    )
    .limit(limit);

  let filled = 0;
  const errors: string[] = [];

  for (const { order, quote, instrument } of rows) {
    if (!isTradingNow(instrument.marketCode as MarketCode, quote.asOf)) {
      continue;
    }
    const price = Number(quote.price);
    const limitPrice = Number(order.limitPrice);
    const crossed =
      order.side === "buy" ? price <= limitPrice : price >= limitPrice;
    if (!crossed) continue;

    try {
      const didFill = await db.transaction(async (tx) => {
        const [fresh] = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, order.id))
          .for("update");
        if (!fresh || !["open", "partially_filled"].includes(fresh.status)) {
          return false;
        }

        const [account] = await tx
          .select()
          .from(accounts)
          .where(eq(accounts.id, fresh.accountId))
          .for("update");
        if (!account) return false;

        await fillWithin(tx, {
          account,
          instrumentId: fresh.instrumentId,
          side: fresh.side,
          qty: Number(fresh.qty) - Number(fresh.filledQty),
          price,
          limitPrice: fresh.limitPrice ? Number(fresh.limitPrice) : null,
          type: "limit",
          existingOrderId: fresh.id,
          maxQty: MAX_FILL_QTY,
        });
        return true;
      });
      if (didFill) filled++;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  return { checked: rows.length, filled, errors: errors.slice(0, 5) };
}

/**
 * Evaluate resting stop-loss orders against the latest quotes:
 * SL-M fills at market once triggered; SL becomes a limit order (filling
 * immediately if marketable).
 */
export async function processStopOrders(limit = 100) {
  const db = getDb();

  const rows = await db
    .select({ order: orders, quote: quotes, instrument: instruments })
    .from(orders)
    .innerJoin(quotes, eq(quotes.instrumentId, orders.instrumentId))
    .innerJoin(instruments, eq(instruments.id, orders.instrumentId))
    .where(
      and(
        inArray(orders.status, ["open", "partially_filled"]),
        inArray(orders.type, ["sl", "sl_m"]),
      ),
    )
    .limit(limit);

  let triggered = 0;
  const errors: string[] = [];

  for (const { order, quote, instrument } of rows) {
    if (!isTradingNow(instrument.marketCode as MarketCode, quote.asOf)) {
      continue;
    }
    const price = Number(quote.price);
    const trigger = Number(order.triggerPrice);
    const crossed =
      order.side === "buy" ? price >= trigger : price <= trigger;
    if (!crossed) continue;

    try {
      const outcome = await db.transaction(async (tx) => {
        const [fresh] = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, order.id))
          .for("update");
        if (!fresh || !["open", "partially_filled"].includes(fresh.status)) {
          return null;
        }

        const [account] = await tx
          .select()
          .from(accounts)
          .where(eq(accounts.id, fresh.accountId))
          .for("update");
        if (!account) return null;

        if (fresh.type === "sl_m") {
          await fillWithin(tx, {
            account,
            instrumentId: fresh.instrumentId,
            side: fresh.side,
            qty: Number(fresh.qty) - Number(fresh.filledQty),
            price,
            limitPrice: null,
            type: "sl_m",
            existingOrderId: fresh.id,
            maxQty: MAX_FILL_QTY,
          });
          return "filled" as const;
        }

        const limit = Number(fresh.limitPrice);
        const marketable =
          fresh.side === "buy" ? price <= limit : price >= limit;
        if (marketable) {
          await fillWithin(tx, {
            account,
            instrumentId: fresh.instrumentId,
            side: fresh.side,
            qty: Number(fresh.qty) - Number(fresh.filledQty),
            price,
            limitPrice: limit,
            type: "sl",
            existingOrderId: fresh.id,
            maxQty: MAX_FILL_QTY,
          });
          return "filled" as const;
        }

        // Not marketable yet: turn it into a plain resting limit order.
        await tx
          .update(orders)
          .set({ type: "limit", triggerPrice: null })
          .where(eq(orders.id, fresh.id));
        return "converted" as const;
      });
      if (outcome) triggered++;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  return { checked: rows.length, triggered, errors: errors.slice(0, 5) };
}

export async function cancelOrder(playerId: string, orderId: string) {  const db = getDb();
  const accountIds = db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.playerId, playerId));

  const cancelled = await db
    .update(orders)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.status, "open"),
        inArray(orders.accountId, accountIds),
      ),
    )
    .returning({ id: orders.id });

  if (cancelled.length === 0) {
    throw new TradeError("Order not found or not open");
  }
  return { cancelled: cancelled[0].id };
}

export type AmendOrderInput = { qty?: number; limitPrice?: number };

/**
 * Edit an open limit order (cancel-replace semantics, in place). If the new
 * terms are marketable it fills immediately.
 */
export async function amendOrder(
  playerId: string,
  orderId: string,
  input: AmendOrderInput,
) {
  if (input.qty == null && input.limitPrice == null) {
    throw new TradeError("Nothing to amend");
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update");

    if (!order || order.status !== "open" || order.type !== "limit") {
      throw new TradeError("Only open limit orders can be edited");
    }

    const [account] = await tx
      .select()
      .from(accounts)
      .where(eq(accounts.id, order.accountId))
      .for("update");
    if (!account || account.playerId !== playerId) {
      throw new TradeError("Order not found");
    }

    const qty =
      input.qty != null
        ? Math.round(input.qty * 10000) / 10000
        : Number(order.qty);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new TradeError("Quantity must be positive");
    }

    const limitPrice =
      input.limitPrice != null ? input.limitPrice : Number(order.limitPrice);
    if (!Number.isFinite(limitPrice) || limitPrice <= 0) {
      throw new TradeError("Limit price must be positive");
    }

    await tx
      .update(orders)
      .set({ qty: String(qty), limitPrice: String(limitPrice) })
      .where(eq(orders.id, orderId));

    const [quote] = await tx
      .select()
      .from(quotes)
      .where(eq(quotes.instrumentId, order.instrumentId))
      .limit(1);
    const [instrument] = await tx
      .select()
      .from(instruments)
      .where(eq(instruments.id, order.instrumentId))
      .limit(1);

    if (quote && instrument) {
      const tradingNow = isTradingNow(
        instrument.marketCode as MarketCode,
        quote.asOf,
      );
      const price = Number(quote.price);
      const crossed =
        order.side === "buy" ? price <= limitPrice : price >= limitPrice;
      if (tradingNow && crossed) {
        const filled = await fillWithin(tx, {
          account,
          instrumentId: order.instrumentId,
          side: order.side,
          qty,
          price,
          limitPrice,
          type: "limit",
          existingOrderId: order.id,
        });
        return {
          orderId: order.id,
          status: "filled" as const,
          filledQty: filled.filledQty,
          avgFillPrice: price,
        };
      }
    }

    return { orderId: order.id, status: "open" as const, qty, limitPrice };
  });
}

export async function getPortfolio(playerId: string) {
  const db = getDb();

  const accountRows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.playerId, playerId));

  const positionRows = await db
    .select({ position: positions, instrument: instruments, quote: quotes })
    .from(positions)
    .innerJoin(accounts, eq(accounts.id, positions.accountId))
    .innerJoin(instruments, eq(instruments.id, positions.instrumentId))
    .leftJoin(quotes, eq(quotes.instrumentId, positions.instrumentId))
    .where(eq(accounts.playerId, playerId));

  return {
    accounts: accountRows.map((a) => ({
      id: a.id,
      currency: a.currency,
      cash: Number(a.cashBalance),
    })),
    positions: positionRows.map(({ position, instrument, quote }) => {
      const qty = Number(position.qty);
      const avgCost = Number(position.avgCost);
      const ltp = quote ? Number(quote.price) : null;
      const prevClose = quote?.prevClose ? Number(quote.prevClose) : null;
      return {
        symbol: instrument.symbol,
        name: instrument.name,
        market: instrument.marketCode as MarketCode,
        currency: instrument.currency,
        qty,
        avgCost,
        ltp,
        marketValue: ltp == null ? null : qty * ltp,
        pnl: ltp == null ? null : (ltp - avgCost) * qty,
        dayPnl:
          ltp == null || prevClose == null ? null : (ltp - prevClose) * qty,
        dayPct:
          ltp == null || !prevClose
            ? null
            : ((ltp - prevClose) / prevClose) * 100,
      };
    }),
  };
}

export async function getPlayerOrders(playerId: string, limit = 50) {
  const db = getDb();
  return db
    .select({ order: orders, instrument: instruments, account: accounts })
    .from(orders)
    .innerJoin(accounts, eq(accounts.id, orders.accountId))
    .innerJoin(instruments, eq(instruments.id, orders.instrumentId))
    .where(eq(accounts.playerId, playerId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

/* ------------------------------------------------------------------ */
/* GTT orders (Good Till Triggered)                                     */
/* ------------------------------------------------------------------ */

export type PlaceGttInput = {
  playerId: string;
  symbol: string;
  side: OrderSide;
  qty: number;
  orderType: OrderKind;
  limitPrice?: number;
  triggerPrice: number;
  expiresAt?: Date;
};

export async function placeGttOrder(input: PlaceGttInput) {
  if (!Number.isFinite(input.qty) || input.qty <= 0) {
    throw new TradeError("Quantity must be positive");
  }
  if (!Number.isFinite(input.triggerPrice) || input.triggerPrice <= 0) {
    throw new TradeError("Trigger price must be positive");
  }
  if (input.orderType === "limit" && (!input.limitPrice || input.limitPrice <= 0)) {
    throw new TradeError("A limit price is required for limit GTT orders");
  }

  const db = getDb();
  const [row] = await db
    .select({ instrument: instruments })
    .from(instruments)
    .where(eq(instruments.symbol, input.symbol.toUpperCase()))
    .limit(1);
  if (!row) {
    throw new TradeError(`Unknown instrument: ${input.symbol}`);
  }
  const instrument = row.instrument;

  const quote = await getOrRefreshQuote(instrument);
  if (!quote) {
    throw new TradeError("No price available for this instrument right now");
  }

  const [account] = await db
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.playerId, input.playerId),
        eq(accounts.currency, instrument.currency),
      ),
    )
    .limit(1);
  if (!account) {
    throw new TradeError(`No ${instrument.currency} account for this player`);
  }

  const current = Number(quote.price);
  const direction = input.triggerPrice >= current ? "above" : "below";

  const [gtt] = await db
    .insert(gttOrders)
    .values({
      accountId: account.id,
      instrumentId: instrument.id,
      side: input.side,
      orderType: input.orderType,
      qty: String(input.qty),
      limitPrice:
        input.limitPrice == null ? null : String(input.limitPrice),
      triggerPrice: String(input.triggerPrice),
      triggerDirection: direction,
      expiresAt:
        input.expiresAt ?? new Date(Date.now() + 365 * 24 * 3600 * 1000),
    })
    .returning();

  return {
    gttId: gtt.id,
    symbol: instrument.symbol,
    triggerPrice: input.triggerPrice,
    triggerDirection: direction,
    status: gtt.status,
  };
}

export async function cancelGttOrder(playerId: string, gttId: string) {
  const db = getDb();
  const accountIds = db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.playerId, playerId));

  const cancelled = await db
    .update(gttOrders)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(gttOrders.id, gttId),
        eq(gttOrders.status, "active"),
        inArray(gttOrders.accountId, accountIds),
      ),
    )
    .returning({ id: gttOrders.id });

  if (cancelled.length === 0) {
    throw new TradeError("GTT order not found or not active");
  }
  return { cancelled: cancelled[0].id };
}

export async function getPlayerGtts(playerId: string, limit = 20) {
  const db = getDb();
  return db
    .select({ gtt: gttOrders, instrument: instruments })
    .from(gttOrders)
    .innerJoin(accounts, eq(accounts.id, gttOrders.accountId))
    .innerJoin(instruments, eq(instruments.id, gttOrders.instrumentId))
    .where(eq(accounts.playerId, playerId))
    .orderBy(desc(gttOrders.createdAt))
    .limit(limit);
}

/**
 * Evaluate active GTTs against the latest quotes. Called by the poller after
 * each quote refresh. A triggered GTT places its underlying order through
 * the normal engine (so funds/positions are checked at trigger time).
 */
export async function processGttOrders(limit = 100) {
  const db = getDb();

  const rows = await db
    .select({ gtt: gttOrders, quote: quotes, instrument: instruments })
    .from(gttOrders)
    .innerJoin(quotes, eq(quotes.instrumentId, gttOrders.instrumentId))
    .innerJoin(instruments, eq(instruments.id, gttOrders.instrumentId))
    .where(eq(gttOrders.status, "active"))
    .limit(limit);

  let triggered = 0;
  let rejected = 0;
  let expired = 0;

  for (const { gtt, quote, instrument } of rows) {
    if (gtt.expiresAt && gtt.expiresAt.getTime() < Date.now()) {
      const claimed = await db
        .update(gttOrders)
        .set({ status: "expired" })
        .where(and(eq(gttOrders.id, gtt.id), eq(gttOrders.status, "active")))
        .returning({ id: gttOrders.id });
      if (claimed.length > 0) expired++;
      continue;
    }

    const price = Number(quote.price);
    const trigger = Number(gtt.triggerPrice);
    const crossed =
      gtt.triggerDirection === "above" ? price >= trigger : price <= trigger;
    if (
      !crossed ||
      !isTradingNow(instrument.marketCode as MarketCode, quote.asOf)
    ) {
      continue;
    }

    // Claim atomically so two pollers can never both trigger it.
    const claimed = await db
      .update(gttOrders)
      .set({ status: "triggered", triggeredAt: new Date() })
      .where(and(eq(gttOrders.id, gtt.id), eq(gttOrders.status, "active")))
      .returning({ id: gttOrders.id });
    if (claimed.length === 0) continue;

    try {
      const [account] = await db
        .select()
        .from(accounts)
        .where(eq(accounts.id, gtt.accountId))
        .limit(1);
      if (!account) throw new TradeError("Account missing");

      const result = await placeOrder({
        playerId: account.playerId,
        symbol: instrument.symbol,
        side: gtt.side,
        qty: Number(gtt.qty),
        type: gtt.orderType,
        limitPrice: gtt.limitPrice ? Number(gtt.limitPrice) : undefined,
      });

      await db
        .update(gttOrders)
        .set({ orderId: result.orderId })
        .where(eq(gttOrders.id, gtt.id));
      triggered++;
    } catch (error) {
      const message =
        error instanceof TradeError ? error.message : "Order failed";
      await db
        .update(gttOrders)
        .set({ status: "rejected", lastError: message })
        .where(eq(gttOrders.id, gtt.id));
      rejected++;
    }
  }

  return { checked: rows.length, triggered, rejected, expired };
}
