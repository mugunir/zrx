import { and, eq, inArray } from "drizzle-orm";
import { AgentManager } from "@/components/app/agent-manager";
import { requireViewer } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { accounts, players } from "@/lib/db/schema";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  const viewer = await requireViewer();
  const db = getDb();

  const agentRows = await db
    .select()
    .from(players)
    .where(
      and(
        eq(players.ownerUserId, viewer.user.id),
        eq(players.type, "agent"),
      ),
    );

  const accountRows =
    agentRows.length > 0
      ? await db
          .select()
          .from(accounts)
          .where(inArray(accounts.playerId, agentRows.map((a) => a.id)))
      : [];

  const agents = agentRows.map((agent) => ({
    id: agent.id,
    name: agent.name,
    hasApiKey: Boolean(agent.apiKeyHash),
    cashInr: Number(
      accountRows.find(
        (a) => a.playerId === agent.id && a.currency === "INR",
      )?.cashBalance ?? 0,
    ),
    cashUsd: Number(
      accountRows.find(
        (a) => a.playerId === agent.id && a.currency === "USD",
      )?.cashBalance ?? 0,
    ),
  }));

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-violet">
          Agent desk
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Agents
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Give your bots an identity, capital and an API key.
        </p>
      </div>
      <AgentManager agents={agents} />
    </div>
  );
}
