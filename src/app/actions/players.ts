"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { requireViewer } from "@/lib/auth/viewer";
import { ACTIVE_PLAYER_COOKIE } from "@/lib/auth/constants";
import { getDb } from "@/lib/db";
import { players } from "@/lib/db/schema";

export async function switchPlayerAction(playerId: string) {
  const viewer = await requireViewer();

  const [target] = await getDb()
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);

  if (!target || target.ownerUserId !== viewer.user.id) {
    return { ok: false as const, error: "Player not found." };
  }

  const store = await cookies();
  store.set(ACTIVE_PLAYER_COOKIE, target.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  return { ok: true as const, name: target.name };
}
