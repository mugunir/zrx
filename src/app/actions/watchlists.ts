"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireViewer } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { watchlistItems, watchlists } from "@/lib/db/schema";

export type WatchlistActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

const idSchema = z.string().uuid();

async function ownedList(listId: string, playerId: string) {
  const [list] = await getDb()
    .select()
    .from(watchlists)
    .where(and(eq(watchlists.id, listId), eq(watchlists.playerId, playerId)))
    .limit(1);
  return list ?? null;
}

export async function createWatchlistAction(
  name: string,
): Promise<WatchlistActionState> {
  const viewer = await requireViewer();
  const parsed = z.string().trim().min(1).max(30).safeParse(name);
  if (!parsed.success) {
    return { ok: false, error: "Name must be 1–30 characters." };
  }
  await getDb()
    .insert(watchlists)
    .values({ playerId: viewer.player.id, name: parsed.data });
  revalidatePath("/watchlist");
  return { ok: true, message: `Created ${parsed.data}.` };
}

export async function deleteWatchlistAction(
  listId: string,
): Promise<WatchlistActionState> {
  const viewer = await requireViewer();
  if (!idSchema.safeParse(listId).success) {
    return { ok: false, error: "Invalid list." };
  }
  await getDb()
    .delete(watchlists)
    .where(
      and(eq(watchlists.id, listId), eq(watchlists.playerId, viewer.player.id)),
    );
  revalidatePath("/watchlist");
  return { ok: true };
}

export async function addToWatchlistAction(
  listId: string,
  instrumentId: string,
): Promise<WatchlistActionState> {
  const viewer = await requireViewer();
  if (!(await ownedList(listId, viewer.player.id))) {
    return { ok: false, error: "List not found." };
  }

  const db = getDb();
  const [row] = await db
    .select({
      max: sql<number>`coalesce(max(${watchlistItems.sortOrder}), 0)::int`,
    })
    .from(watchlistItems)
    .where(eq(watchlistItems.watchlistId, listId));

  await db
    .insert(watchlistItems)
    .values({ watchlistId: listId, instrumentId, sortOrder: (row?.max ?? 0) + 1 })
    .onConflictDoNothing();

  revalidatePath("/watchlist");
  return { ok: true };
}

export async function removeFromWatchlistAction(
  listId: string,
  instrumentId: string,
): Promise<WatchlistActionState> {
  const viewer = await requireViewer();
  if (!(await ownedList(listId, viewer.player.id))) {
    return { ok: false, error: "List not found." };
  }
  await getDb()
    .delete(watchlistItems)
    .where(
      and(
        eq(watchlistItems.watchlistId, listId),
        eq(watchlistItems.instrumentId, instrumentId),
      ),
    );
  revalidatePath("/watchlist");
  return { ok: true };
}

export async function reorderWatchlistAction(
  listId: string,
  orderedInstrumentIds: string[],
): Promise<WatchlistActionState> {
  const viewer = await requireViewer();
  if (!(await ownedList(listId, viewer.player.id))) {
    return { ok: false, error: "List not found." };
  }

  const db = getDb();
  for (let i = 0; i < orderedInstrumentIds.length; i++) {
    await db
      .update(watchlistItems)
      .set({ sortOrder: i + 1 })
      .where(
        and(
          eq(watchlistItems.watchlistId, listId),
          eq(watchlistItems.instrumentId, orderedInstrumentIds[i]),
        ),
      );
  }
  revalidatePath("/watchlist");
  return { ok: true };
}
