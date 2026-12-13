"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireViewer } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { watchlistItems, watchlists } from "@/lib/db/schema";
import { cancelOrder, placeOrder, TradeError } from "@/lib/trading/engine";

export type TradeActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

const orderInput = z.object({
  symbol: z.string().min(1).max(32),
  side: z.enum(["buy", "sell"]),
  qty: z.number().positive().max(1_000_000),
  type: z.enum(["market", "limit"]),
  limitPrice: z.number().positive().optional(),
});

function revalidateArena() {
  revalidatePath("/dashboard");
  revalidatePath("/markets");
  revalidatePath("/leaderboard");
}

export async function placeOrderAction(
  input: unknown,
): Promise<TradeActionState> {
  const viewer = await requireViewer();
  const parsed = orderInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid order." };

  try {
    const result = await placeOrder({
      playerId: viewer.player.id,
      ...parsed.data,
    });
    revalidateArena();
    return {
      ok: true,
      message:
        result.status === "filled"
          ? `Filled ${result.filledQty} ${result.symbol} @ ${result.avgFillPrice}`
          : `Limit order resting for ${result.symbol}`,
    };
  } catch (error) {
    if (error instanceof TradeError) return { ok: false, error: error.message };
    console.error("placeOrderAction failed", error);
    return { ok: false, error: "Order failed. Try again." };
  }
}

export async function cancelOrderAction(
  orderId: string,
): Promise<TradeActionState> {
  const viewer = await requireViewer();
  try {
    await cancelOrder(viewer.player.id, orderId);
    revalidateArena();
    return { ok: true, message: "Order cancelled." };
  } catch (error) {
    if (error instanceof TradeError) return { ok: false, error: error.message };
    return { ok: false, error: "Could not cancel order." };
  }
}

export async function toggleWatchlistAction(
  instrumentId: string,
): Promise<TradeActionState & { watching?: boolean }> {
  const viewer = await requireViewer();
  const db = getDb();

  let [list] = await db
    .select()
    .from(watchlists)
    .where(eq(watchlists.playerId, viewer.player.id))
    .limit(1);
  if (!list) {
    [list] = await db
      .insert(watchlists)
      .values({ playerId: viewer.player.id, name: "Default" })
      .returning();
  }

  const [existing] = await db
    .select()
    .from(watchlistItems)
    .where(
      and(
        eq(watchlistItems.watchlistId, list.id),
        eq(watchlistItems.instrumentId, instrumentId),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .delete(watchlistItems)
      .where(
        and(
          eq(watchlistItems.watchlistId, list.id),
          eq(watchlistItems.instrumentId, instrumentId),
        ),
      );
    revalidateArena();
    return { ok: true, watching: false };
  }

  await db
    .insert(watchlistItems)
    .values({ watchlistId: list.id, instrumentId })
    .onConflictDoNothing();
  revalidateArena();
  return { ok: true, watching: true };
}
