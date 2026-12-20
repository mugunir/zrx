import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { instruments, priceAlerts, quotes } from "@/lib/db/schema";

/** Flip active alerts whose target price has been crossed. */
export async function processAlerts() {
  const db = getDb();

  const rows = await db
    .select({ alert: priceAlerts, quote: quotes })
    .from(priceAlerts)
    .innerJoin(quotes, eq(quotes.instrumentId, priceAlerts.instrumentId))
    .where(eq(priceAlerts.status, "active"))
    .limit(200);

  let triggered = 0;
  for (const { alert, quote } of rows) {
    const price = Number(quote.price);
    const target = Number(alert.price);
    const crossed =
      alert.direction === "above" ? price >= target : price <= target;
    if (!crossed) continue;

    const claimed = await db
      .update(priceAlerts)
      .set({ status: "triggered", triggeredAt: new Date() })
      .where(and(eq(priceAlerts.id, alert.id), eq(priceAlerts.status, "active")))
      .returning({ id: priceAlerts.id });
    if (claimed.length > 0) triggered++;
  }

  return { checked: rows.length, triggered };
}

export async function getPlayerAlerts(playerId: string, instrumentId?: string) {
  const db = getDb();
  return db
    .select({
      alert: priceAlerts,
      instrument: instruments,
      quote: quotes,
    })
    .from(priceAlerts)
    .innerJoin(instruments, eq(instruments.id, priceAlerts.instrumentId))
    .leftJoin(quotes, eq(quotes.instrumentId, priceAlerts.instrumentId))
    .where(
      instrumentId
        ? and(
            eq(priceAlerts.playerId, playerId),
            eq(priceAlerts.instrumentId, instrumentId),
          )
        : eq(priceAlerts.playerId, playerId),
    )
    .orderBy(desc(priceAlerts.createdAt))
    .limit(20);
}
