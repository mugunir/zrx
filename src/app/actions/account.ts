"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireViewer } from "@/lib/auth/viewer";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { players, users } from "@/lib/db/schema";

export type AccountActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

const passwordSchema = z.object({
  current: z.string().min(1),
  next: z.string().min(8).max(100),
});

export async function changePasswordAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const viewer = await requireViewer();

  const parsed = passwordSchema.safeParse({
    current: formData.get("current"),
    next: formData.get("next"),
  });
  if (!parsed.success) {
    return { ok: false, error: "New password must be at least 8 characters." };
  }

  const db = getDb();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, viewer.user.id))
    .limit(1);

  if (!user || !verifyPassword(parsed.data.current, user.passwordHash)) {
    return { ok: false, error: "Current password is incorrect." };
  }

  await db
    .update(users)
    .set({ passwordHash: hashPassword(parsed.data.next) })
    .where(eq(users.id, user.id));

  return { ok: true, message: "Password updated." };
}

const profileSchema = z.object({
  name: z.string().trim().min(2).max(40),
});

export async function updateProfileAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const viewer = await requireViewer();
  const parsed = profileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { ok: false, error: "Name must be 2–40 characters." };
  }

  const db = getDb();
  await db
    .update(users)
    .set({ name: parsed.data.name })
    .where(eq(users.id, viewer.user.id));

  // Keep the human player in sync; agents keep their own names.
  await db
    .update(players)
    .set({ name: parsed.data.name })
    .where(
      and(eq(players.id, viewer.player.id), eq(players.type, "human")),
    );

  revalidatePath("/", "layout");
  return { ok: true, message: "Profile updated." };
}
