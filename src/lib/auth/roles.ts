import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

/**
 * Promote or demote a member, with lockout guards. The actor is passed in so
 * the rule is testable without cookies; the server action enforces admin auth.
 */
export async function setUserAdmin({
  actorUserId,
  targetUserId,
  isAdmin,
}: {
  actorUserId: string;
  targetUserId: string;
  isAdmin: boolean;
}) {
  if (actorUserId === targetUserId) {
    return { ok: false as const, error: "You can't change your own role." };
  }

  const db = getDb();
  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, targetUserId))
    .limit(1);
  if (!target) return { ok: false as const, error: "Member not found." };

  if (!isAdmin && target.isAdmin) {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.isAdmin, true));
    if ((row?.count ?? 0) <= 1) {
      return { ok: false as const, error: "At least one admin must remain." };
    }
  }

  await db.update(users).set({ isAdmin }).where(eq(users.id, targetUserId));
  return { ok: true as const, name: target.name, isAdmin };
}
