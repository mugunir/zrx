"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireViewer } from "@/lib/auth/viewer";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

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
