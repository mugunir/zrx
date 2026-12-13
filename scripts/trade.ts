import "./env";

import { eq } from "drizzle-orm";

async function main() {
  const { getDb } = await import("../src/lib/db");
  const { instruments, orders, players, quotes } = await import(
    "../src/lib/db/schema"
  );
  const { cancelOrder, getPortfolio, matchOpenOrders, placeOrder, TradeError } =
    await import("../src/lib/trading/engine");

  const db = getDb();
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.name, "Mugun"))
    .limit(1);
  if (!player) throw new Error("Run `npm run db:seed` first");

  const [row] = await db
    .select({ instrument: instruments, quote: quotes })
    .from(instruments)
    .innerJoin(quotes, eq(quotes.instrumentId, instruments.id))
    .where(eq(instruments.symbol, "RELIANCE.NS"))
    .limit(1);
  if (!row) throw new Error("Poll quotes first: `npm run poll`");
  const price = Number(row.quote.price);
  console.log(`RELIANCE.NS last price: ${price}\n`);

  const buy = await placeOrder({
    playerId: player.id,
    symbol: "RELIANCE.NS",
    side: "buy",
    qty: 5,
    type: "market",
  });
  console.log("1. market buy        ", JSON.stringify(buy));

  const portfolio = await getPortfolio(player.id);
  const position = portfolio.positions.find((p) => p.symbol === "RELIANCE.NS");
  console.log("2. portfolio position", JSON.stringify(position));

  const resting = await placeOrder({
    playerId: player.id,
    symbol: "RELIANCE.NS",
    side: "sell",
    qty: 2,
    type: "limit",
    limitPrice: Math.round(price * 1.5),
  });
  console.log("3. resting limit sell", JSON.stringify(resting));
  console.log("   cancelled         ", JSON.stringify(await cancelOrder(player.id, resting.orderId)));

  const pending = await placeOrder({
    playerId: player.id,
    symbol: "RELIANCE.NS",
    side: "buy",
    qty: 1,
    type: "limit",
    limitPrice: Math.round(price * 0.5 * 100) / 100,
  });
  console.log("4. resting limit buy ", JSON.stringify(pending));

  // Simulate the price crossing the limit, then let the matcher fill it.
  await db
    .update(orders)
    .set({ limitPrice: (price * 1.1).toFixed(2) })
    .where(eq(orders.id, pending.orderId));
  console.log("   matcher           ", JSON.stringify(await matchOpenOrders()));

  try {
    await placeOrder({
      playerId: player.id,
      symbol: "RELIANCE.NS",
      side: "buy",
      qty: 10_000_000,
      type: "market",
    });
    console.log("5. FAILED: oversized order was accepted");
    process.exitCode = 1;
  } catch (error) {
    console.log(
      "5. oversized rejected",
      error instanceof TradeError ? error.message : error,
    );
  }

  const final = await getPortfolio(player.id);
  console.log("\nFinal accounts:", JSON.stringify(final.accounts));
}

main()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
