import { and, desc, eq, gt, inArray, lte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { players, seasonEntries, seasons, users } from "@/lib/db/schema";
import { getLeaderboard, type LeaderboardPlayer } from "./leaderboard";

export type Season = typeof seasons.$inferSelect;

export type SeasonStatus = "active" | "upcoming" | "ended";

/** Server-side helpers so components never read the clock during render. */
export function seasonStatus(season: { startsAt: Date; endsAt: Date }): SeasonStatus {
  const now = Date.now();
  if (season.startsAt.getTime() > now) return "upcoming";
  if (season.endsAt.getTime() > now) return "active";
  return "ended";
}

export function seasonDaysLeft(endsAt: Date) {
  return Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / 86_400_000));
}

export async function getActiveSeason(): Promise<Season | null> {
  const now = new Date();
  const [season] = await getDb()
    .select()
    .from(seasons)
    .where(and(lte(seasons.startsAt, now), gt(seasons.endsAt, now)))
    .orderBy(desc(seasons.startsAt))
    .limit(1);
  return season ?? null;
}

export async function getAllSeasons() {
  return getDb().select().from(seasons).orderBy(desc(seasons.startsAt));
}

/** Standings for the active season: return since each player's start equity. */
export async function getSeasonStandings(): Promise<{
  season: Season;
  rows: LeaderboardPlayer[];
} | null> {
  const season = await getActiveSeason();
  if (!season) return null;

  const [entries, leaderboard] = await Promise.all([
    getDb()
      .select({ entry: seasonEntries, player: players, ownerName: users.name })
      .from(seasonEntries)
      .innerJoin(players, eq(players.id, seasonEntries.playerId))
      .innerJoin(users, eq(users.id, players.ownerUserId))
      .where(eq(seasonEntries.seasonId, season.id)),
    getLeaderboard(),
  ]);

  const current = new Map(leaderboard.map((p) => [p.id, p]));

  const rows: LeaderboardPlayer[] = entries
    .map(({ entry, player, ownerName }) => {
      const now = current.get(player.id);
      const startEquity = Number(entry.startEquity);
      const equity = now?.equityInr ?? startEquity;
      return {
        id: player.id,
        name: player.name,
        kind: player.type,
        owner: ownerName === player.name ? null : ownerName,
        equityInr: equity,
        returnPct:
          startEquity > 0 ? ((equity - startEquity) / startEquity) * 100 : 0,
        dayPct: now?.dayPct ?? 0,
      };
    })
    .sort((a, b) => b.returnPct - a.returnPct);

  return { season, rows };
}

/** Create a season and capture every player's current equity as the baseline. */
export async function startSeason({
  name,
  days = 30,
}: {
  name: string;
  days?: number;
}) {
  const db = getDb();
  const leaderboard = await getLeaderboard();
  const startsAt = new Date();
  const endsAt = new Date(Date.now() + days * 86_400_000);

  const [season] = await db
    .insert(seasons)
    .values({ name, startsAt, endsAt })
    .returning();

  if (leaderboard.length > 0) {
    await db.insert(seasonEntries).values(
      leaderboard.map((p) => ({
        seasonId: season.id,
        playerId: p.id,
        startEquity: p.equityInr.toFixed(2),
      })),
    );
  }

  return season;
}

export async function endSeason(seasonId: string) {
  const [season] = await getDb()
    .update(seasons)
    .set({ endsAt: new Date() })
    .where(eq(seasons.id, seasonId))
    .returning();
  if (season) await finalizeSeason(season.id);
  return season ?? null;
}

/**
 * Freeze final equity for every entry of a season. Idempotent: entries that
 * already have an end equity are left alone.
 */
export async function finalizeSeason(seasonId: string) {
  const db = getDb();
  const [entries, leaderboard] = await Promise.all([
    db
      .select()
      .from(seasonEntries)
      .where(eq(seasonEntries.seasonId, seasonId)),
    getLeaderboard(),
  ]);

  const current = new Map(leaderboard.map((p) => [p.id, p]));
  let updated = 0;

  for (const entry of entries) {
    if (entry.endEquity != null) continue;
    const equity = current.get(entry.playerId)?.equityInr;
    if (equity == null) continue;
    await db
      .update(seasonEntries)
      .set({ endEquity: equity.toFixed(2) })
      .where(
        and(
          eq(seasonEntries.seasonId, seasonId),
          eq(seasonEntries.playerId, entry.playerId),
        ),
      );
    updated++;
  }

  return { entries: entries.length, updated };
}

/** Called from the daily cron so expired seasons keep their standings. */
export async function finalizeExpiredSeasons() {
  const expired = await getDb()
    .select({ id: seasons.id })
    .from(seasons)
    .where(lte(seasons.endsAt, new Date()));

  let finalized = 0;
  for (const season of expired) {
    const result = await finalizeSeason(season.id);
    if (result.updated > 0) finalized++;
  }
  return { seasons: expired.length, finalized };
}

export type SeasonHistoryRow = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  standings: Array<{
    name: string;
    kind: "human" | "agent";
    startEquity: number;
    endEquity: number;
    returnPct: number;
  }>;
};

/** Ended seasons with their frozen top-3 standings. */
export async function getSeasonHistory(
  limit = 5,
): Promise<SeasonHistoryRow[]> {
  const db = getDb();

  const seasonRows = await db
    .select()
    .from(seasons)
    .where(lte(seasons.endsAt, new Date()))
    .orderBy(desc(seasons.endsAt))
    .limit(limit);

  if (seasonRows.length === 0) return [];

  const entryRows = await db
    .select({ entry: seasonEntries, player: players })
    .from(seasonEntries)
    .innerJoin(players, eq(players.id, seasonEntries.playerId))
    .where(
      inArray(
        seasonEntries.seasonId,
        seasonRows.map((s) => s.id),
      ),
    );

  return seasonRows.map((season) => {
    const standings = entryRows
      .filter(
        ({ entry }) => entry.seasonId === season.id && entry.endEquity != null,
      )
      .map(({ entry, player }) => {
        const start = Number(entry.startEquity);
        const end = Number(entry.endEquity);
        return {
          name: player.name,
          kind: player.type,
          startEquity: start,
          endEquity: end,
          returnPct: start > 0 ? ((end - start) / start) * 100 : 0,
        };
      })
      .sort((a, b) => b.returnPct - a.returnPct)
      .slice(0, 3);

    return {
      id: season.id,
      name: season.name,
      startsAt: season.startsAt.toISOString(),
      endsAt: season.endsAt.toISOString(),
      standings,
    };
  });
}
