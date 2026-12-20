import { ilike, or, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { instruments, players } from "@/lib/db/schema";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const raw = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  // Strip LIKE wildcards so user input can't broaden the match.
  const q = raw.replace(/[%_]/g, "");
  if (q.length === 0) {
    return Response.json({ instruments: [], players: [] });
  }

  const db = getDb();
  const [instrumentRows, playerRows] = await Promise.all([
    db
      .select({
        id: instruments.id,
        symbol: instruments.symbol,
        name: instruments.name,
        market: instruments.marketCode,
        currency: instruments.currency,
      })
      .from(instruments)
      .where(
        or(
          ilike(instruments.symbol, `%${q}%`),
          ilike(instruments.name, `%${q}%`),
        ),
      )
      .orderBy(
        sql`${instruments.symbol} ilike ${q + "%"} desc`,
        instruments.symbol,
      )
      .limit(6),
    db
      .select({ id: players.id, name: players.name, type: players.type })
      .from(players)
      .where(ilike(players.name, `%${q}%`))
      .limit(4),
  ]);

  return Response.json({ instruments: instrumentRows, players: playerRows });
}
