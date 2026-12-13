import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts, players, positions, quotes, users } from "@/lib/db/schema";
import { getFxRate, toInr } from "./portfolio";

export type LeaderboardPlayer = {
  id: string;
  name: string;
  kind: "human" | "agent";
  owner: string | null;
  equityInr: number;
  returnPct: number;
  dayPct: number;
};

export async function getLeaderboard(): Promise<LeaderboardPlayer[]> {
  const db = getDb();
  const fx = await getFxRate();

  const [playerRows, accountRows, positionRows] = await Promise.all([
    db
      .select({ player: players, ownerName: users.name })
      .from(players)
      .innerJoin(users, eq(users.id, players.ownerUserId)),
    db.select().from(accounts),
    db
      .select({
        accountId: positions.accountId,
        qty: positions.qty,
        currency: accounts.currency,
        ltp: quotes.price,
        prevClose: quotes.prevClose,
      })
      .from(positions)
      .innerJoin(accounts, eq(accounts.id, positions.accountId))
      .leftJoin(quotes, eq(quotes.instrumentId, positions.instrumentId)),
  ]);

  const cashByPlayer = new Map<string, number>();
  for (const a of accountRows) {
    cashByPlayer.set(
      a.playerId,
      (cashByPlayer.get(a.playerId) ?? 0) +
        toInr(Number(a.cashBalance), a.currency, fx),
    );
  }

  const playerByAccount = new Map(accountRows.map((a) => [a.id, a.playerId]));
  const holdingsByPlayer = new Map<string, number>();
  const dayPnlByPlayer = new Map<string, number>();

  for (const p of positionRows) {
    const playerId = playerByAccount.get(p.accountId);
    if (!playerId) continue;
    const qty = Number(p.qty);
    const ltp = Number(p.ltp ?? 0);
    holdingsByPlayer.set(
      playerId,
      (holdingsByPlayer.get(playerId) ?? 0) + toInr(qty * ltp, p.currency, fx),
    );
    if (p.prevClose != null) {
      dayPnlByPlayer.set(
        playerId,
        (dayPnlByPlayer.get(playerId) ?? 0) +
          toInr(qty * (ltp - Number(p.prevClose)), p.currency, fx),
      );
    }
  }

  const startingCapital = 1_000_000 + 100_000 * fx;

  return playerRows
    .map(({ player, ownerName }) => {
      const equity =
        (cashByPlayer.get(player.id) ?? 0) +
        (holdingsByPlayer.get(player.id) ?? 0);
      const dayPnl = dayPnlByPlayer.get(player.id) ?? 0;
      return {
        id: player.id,
        name: player.name,
        kind: player.type,
        owner: ownerName === player.name ? null : ownerName,
        equityInr: equity,
        returnPct:
          startingCapital > 0
            ? ((equity - startingCapital) / startingCapital) * 100
            : 0,
        dayPct:
          equity - dayPnl > 0 ? (dayPnl / (equity - dayPnl)) * 100 : 0,
      };
    })
    .sort((a, b) => b.returnPct - a.returnPct);
}
