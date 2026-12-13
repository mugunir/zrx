"use server";

import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { accounts, invites, players, users, watchlists } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearSessionCookie, createSessionCookie } from "@/lib/auth/session";

export type AuthState = { error?: string };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const signupSchema = z.object({
  name: z.string().trim().min(2).max(40),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(100),
  invite: z.string().trim().min(4).max(64),
});

const STARTING_CASH = [
  { currency: "INR" as const, cashBalance: "1000000.00" },
  { currency: "USD" as const, cashBalance: "100000.00" },
];

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const db = getDb();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    // Small delay to slow down brute force until real rate limiting lands.
    await new Promise((resolve) => setTimeout(resolve, 350));
    return { error: "Invalid email or password." };
  }

  await createSessionCookie(user.id);
  redirect("/dashboard");
}

export async function signupAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    invite: formData.get("invite"),
  });
  if (!parsed.success) {
    return {
      error:
        "Check the form: name (2+ chars), valid email, password (8+ chars) and an invite code.",
    };
  }

  const { name, email, password, invite } = parsed.data;
  const code = invite.toUpperCase();
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const [inviteRow] = await tx
      .select()
      .from(invites)
      .where(and(eq(invites.code, code), isNull(invites.usedByUserId)))
      .for("update");

    if (
      !inviteRow ||
      (inviteRow.expiresAt && inviteRow.expiresAt.getTime() < Date.now())
    ) {
      return { error: "That invite code is invalid or already used." };
    }

    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing) return { error: "An account with that email already exists." };

    const [user] = await tx
      .insert(users)
      .values({ name, email, passwordHash: hashPassword(password) })
      .returning();

    const [player] = await tx
      .insert(players)
      .values({ ownerUserId: user.id, name, type: "human" })
      .returning();

    await tx.insert(accounts).values(
      STARTING_CASH.map((cash) => ({ playerId: player.id, ...cash })),
    );
    await tx.insert(watchlists).values({ playerId: player.id, name: "Default" });
    await tx
      .update(invites)
      .set({ usedByUserId: user.id, usedAt: new Date() })
      .where(eq(invites.id, inviteRow.id));

    return { userId: user.id };
  });

  if ("error" in result) return result;

  await createSessionCookie(result.userId);
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
