import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { players, users } from "@/lib/db/schema";
import { ACTIVE_PLAYER_COOKIE } from "./constants";
import { getSession } from "./session";

/**
 * The logged-in user plus every player they own, and the player the UI is
 * currently acting as (switchable via the sidebar dropdown).
 * Cached per request so layout and pages share one lookup.
 */
export const getViewer = cache(async () => {
  const session = await getSession();
  if (!session) return null;

  const db = getDb();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  if (!user) return null;

  const playerRows = await db
    .select()
    .from(players)
    .where(eq(players.ownerUserId, user.id));

  const store = await cookies();
  const activeId = store.get(ACTIVE_PLAYER_COOKIE)?.value;
  const active =
    playerRows.find((p) => p.id === activeId) ??
    playerRows.find((p) => p.type === "human") ??
    playerRows[0] ??
    null;

  return {
    user,
    player: active,
    players: playerRows,
    agents: playerRows.filter((p) => p.type === "agent"),
  };
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer || !viewer.player) redirect("/login");
  return { ...viewer, player: viewer.player };
}

export async function requireAdmin() {
  const viewer = await requireViewer();
  if (!viewer.user.isAdmin) redirect("/dashboard");
  return viewer;
}
