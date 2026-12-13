"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { invites } from "@/lib/db/schema";

export type InviteActionState = {
  ok: boolean;
  code?: string;
  error?: string;
};

export async function createInviteAction(): Promise<InviteActionState> {
  const viewer = await requireAdmin();
  const code = `ZRX-${randomBytes(4).toString("hex").toUpperCase()}`;

  try {
    await getDb()
      .insert(invites)
      .values({ code, createdByUserId: viewer.user.id });
  } catch {
    return { ok: false, error: "Could not create the invite. Try again." };
  }

  revalidatePath("/admin/invites");
  return { ok: true, code };
}

export async function revokeInviteAction(
  id: string,
): Promise<InviteActionState> {
  await requireAdmin();
  const removed = await getDb()
    .delete(invites)
    .where(and(eq(invites.id, id), isNull(invites.usedByUserId)))
    .returning({ code: invites.code });

  revalidatePath("/admin/invites");
  return removed.length > 0
    ? { ok: true, code: removed[0].code }
    : { ok: false, error: "That invite is already used or gone." };
}
