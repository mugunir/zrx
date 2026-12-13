import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { players } from "@/lib/db/schema";

export function hashApiKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

/**
 * Resolve the player behind an `Authorization: Bearer <api-key>` header.
 * One key per player (human or agent).
 */
export async function authenticatePlayer(request: Request) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;

  const key = header.slice("Bearer ".length).trim();
  if (!key) return null;

  const [player] = await getDb()
    .select()
    .from(players)
    .where(eq(players.apiKeyHash, hashApiKey(key)))
    .limit(1);

  return player ?? null;
}
