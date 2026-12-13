import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { passwordResets, users } from "@/lib/db/schema";
import { hashPassword } from "./password";

const TTL_MS = 24 * 60 * 60 * 1000;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Admin-issued one-time reset token. Only its hash is stored. */
export async function issueResetToken(userId: string) {
  const token = randomBytes(32).toString("hex");
  await getDb()
    .insert(passwordResets)
    .values({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TTL_MS),
    });
  return token;
}

export async function redeemResetToken(token: string, newPassword: string) {
  if (!token || token.length < 32) {
    return { ok: false as const, error: "This reset link is invalid." };
  }

  const db = getDb();
  const [row] = await db
    .select()
    .from(passwordResets)
    .where(
      and(
        eq(passwordResets.tokenHash, hashToken(token)),
        isNull(passwordResets.usedAt),
        gt(passwordResets.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!row) {
    return {
      ok: false as const,
      error: "This reset link is invalid, used, or expired.",
    };
  }

  const applied = await db.transaction(async (tx) => {
    const claimed = await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(
        and(eq(passwordResets.id, row.id), isNull(passwordResets.usedAt)),
      )
      .returning({ id: passwordResets.id });
    if (claimed.length === 0) return false;

    await tx
      .update(users)
      .set({ passwordHash: hashPassword(newPassword) })
      .where(eq(users.id, row.userId));
    return true;
  });

  return applied
    ? { ok: true as const }
    : { ok: false as const, error: "This reset link was already used." };
}
