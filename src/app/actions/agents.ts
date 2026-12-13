"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireViewer } from "@/lib/auth/viewer";
import { hashApiKey } from "@/lib/auth/api-key";
import { getDb } from "@/lib/db";
import { accounts, players } from "@/lib/db/schema";

export type AgentActionState = {
  ok: boolean;
  error?: string;
  agentName?: string;
  /** Returned exactly once, when the key is created or rotated. */
  apiKey?: string;
};

const nameSchema = z.string().trim().min(2).max(40);

export async function createAgentAction(
  name: string,
): Promise<AgentActionState> {
  const viewer = await requireViewer();
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) {
    return { ok: false, error: "Give the agent a name of 2–40 characters." };
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: players.id })
    .from(players)
    .where(
      and(
        eq(players.ownerUserId, viewer.user.id),
        eq(players.name, parsed.data),
      ),
    )
    .limit(1);
  if (existing) return { ok: false, error: "You already have an agent with that name." };

  const apiKey = `zrx_${randomBytes(24).toString("hex")}`;
  const [agent] = await db
    .insert(players)
    .values({
      ownerUserId: viewer.user.id,
      name: parsed.data,
      type: "agent",
      apiKeyHash: hashApiKey(apiKey),
    })
    .returning();

  await db.insert(accounts).values([
    { playerId: agent.id, currency: "INR", cashBalance: "1000000.00" },
    { playerId: agent.id, currency: "USD", cashBalance: "100000.00" },
  ]);

  revalidatePath("/agents");
  revalidatePath("/leaderboard");
  return { ok: true, agentName: agent.name, apiKey };
}

export async function rotateAgentKeyAction(
  agentId: string,
): Promise<AgentActionState> {
  const viewer = await requireViewer();
  const apiKey = `zrx_${randomBytes(24).toString("hex")}`;

  const updated = await getDb()
    .update(players)
    .set({ apiKeyHash: hashApiKey(apiKey) })
    .where(
      and(
        eq(players.id, agentId),
        eq(players.ownerUserId, viewer.user.id),
        eq(players.type, "agent"),
      ),
    )
    .returning({ name: players.name });

  if (updated.length === 0) return { ok: false, error: "Agent not found." };

  revalidatePath("/agents");
  return { ok: true, agentName: updated[0].name, apiKey };
}
