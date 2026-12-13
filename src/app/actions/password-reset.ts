"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/viewer";
import { issueResetToken, redeemResetToken } from "@/lib/auth/reset";

export type ResetActionState = {
  ok: boolean;
  error?: string;
  /** Relative URL for the one-time reset link. */
  path?: string;
};

export async function createResetLinkAction(
  userId: string,
): Promise<ResetActionState> {
  await requireAdmin();
  const parsed = z.string().uuid().safeParse(userId);
  if (!parsed.success) return { ok: false, error: "Invalid user." };

  const token = await issueResetToken(parsed.data);
  return { ok: true, path: `/reset-password?token=${token}` };
}

export async function resetPasswordAction(
  _prev: ResetActionState,
  formData: FormData,
): Promise<ResetActionState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");

  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const result = await redeemResetToken(token, password);
  if (!result.ok) return { ok: false, error: result.error };

  redirect("/login?reset=1");
}
