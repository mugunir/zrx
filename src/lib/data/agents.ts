import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { players, users } from "@/lib/db/schema";
import { getPortfolio } from "@/lib/trading/engine";
import { getFxRate, toInr } from "./portfolio";
import { getOrderHistory } from "./orders";

/** Public agent profile: identity, wallets, holdings and recent orders. */
export async function getAgentProfile(agentId: string) {
  const db = getDb();

  const [row] = await db
    .select({ player: players, ownerName: users.name })
    .from(players)
    .innerJoin(users, eq(users.id, players.ownerUserId))
    .where(and(eq(players.id, agentId), eq(players.type, "agent")))
    .limit(1);

  if (!row) return null;

  const [portfolio, orders, fx] = await Promise.all([
    getPortfolio(agentId),
    getOrderHistory(agentId),
    getFxRate(),
  ]);

  const cashValue = portfolio.accounts.reduce(
    (sum, a) => sum + toInr(a.cash, a.currency, fx),
    0,
  );
  const holdingsValue = portfolio.positions.reduce(
    (sum, p) => sum + toInr(p.marketValue ?? 0, p.currency, fx),
    0,
  );
  const dayPnl = portfolio.positions.reduce(
    (sum, p) => sum + (p.dayPnl == null ? 0 : toInr(p.dayPnl, p.currency, fx)),
    0,
  );

  return {
    player: row.player,
    ownerName: row.ownerName,
    portfolio,
    orders,
    fx,
    equityInr: cashValue + holdingsValue,
    dayPnlInr: dayPnl,
  };
}
