import { and, desc, eq, gt, lte } from "drizzle-orm";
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
  return season ?? null;
}
