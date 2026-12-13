"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/viewer";
import { setUserAdmin } from "@/lib/auth/roles";

export type UserActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

export async function setAdminAction(
  userId: string,
  isAdmin: boolean,
): Promise<UserActionState> {
  const viewer = await requireAdmin();
  const result = await setUserAdmin({
    actorUserId: viewer.user.id,
    targetUserId: userId,
    isAdmin,
  });

  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath("/admin/users");
  return {
    ok: true,
    message: `${result.name} is ${isAdmin ? "now an admin" : "no longer an admin"}.`,
  };
}
