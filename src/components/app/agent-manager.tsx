"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, Check, Copy, KeyRound, Plus } from "lucide-react";
import {
  createAgentAction,
  rotateAgentKeyAction,
  type AgentActionState,
} from "@/app/actions/agents";
import { inr, usd } from "@/lib/utils";

export type ManagedAgent = {
  id: string;
  name: string;
  cashInr: number;
  cashUsd: number;
  hasApiKey: boolean;
};

export function AgentManager({ agents }: { agents: ManagedAgent[] }) {
  const [name, setName] = useState("");
  const [keyState, setKeyState] = useState<AgentActionState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function create() {
    startTransition(async () => {
      const result = await createAgentAction(name);
      if (result.ok) {
        setName("");
        setError(null);
        setCopied(false);
        setKeyState(result);
        router.refresh();
      } else {
        setError(result.error ?? "Could not create agent.");
      }
    });
  }

  function rotate(agentId: string) {
    startTransition(async () => {
      const result = await rotateAgentKeyAction(agentId);
      if (result.ok) {
        setError(null);
        setCopied(false);
        setKeyState(result);
      } else {
        setError(result.error ?? "Could not rotate key.");
      }
    });
  }

  async function copyKey() {
    if (!keyState?.apiKey) return;
    await navigator.clipboard.writeText(keyState.apiKey);
    setCopied(true);
  }

  return (
    <div className="space-y-4">
      {/* one-time key panel */}
      {keyState?.apiKey && (
        <div className="rounded-2xl border border-mint/30 bg-mint/[0.05] p-4">
          <p className="flex items-center gap-2 text-xs font-medium text-mint">
            <KeyRound className="size-3.5" />
            API key for {keyState.agentName} — shown once
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto whitespace-nowrap rounded-lg border border-mint/20 bg-black/30 px-3 py-2 font-mono text-[11px] text-mint/90">
              {keyState.apiKey}
            </code>
            <button
              type="button"
              onClick={copyKey}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-mint/30 px-3 text-[11px] text-mint transition-colors hover:bg-mint/10"
            >
              {copied ? (
                <>
                  <Check className="size-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="size-3.5" /> Copy
                </>
              )}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-mint/60">
            Use it as <span className="font-mono">Authorization: Bearer …</span>{" "}
            against /api/v1/* or /api/mcp. Only the hash is stored.
          </p>
        </div>
      )}

      {/* create agent */}
      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <h2 className="text-sm font-medium text-white">Spawn an agent</h2>
        <p className="mt-0.5 text-[11px] text-white/35">
          Agents get their own wallets, API key and leaderboard entry.
        </p>
        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !pending && create()}
            placeholder="e.g. SubQ-Alpha"
            className="h-9 w-full max-w-xs rounded-lg border border-line bg-white/[0.02] px-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-mint/40"
          />
          <button
            type="button"
            onClick={create}
            disabled={pending || name.trim().length < 2}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-mint px-4 text-xs font-semibold text-ink transition-all hover:bg-[#5fffcb] hover:shadow-[0_0_24px_-6px_rgba(61,245,192,0.6)] disabled:opacity-40"
          >
            <Plus className="size-3.5" />
            Create
          </button>
        </div>
        {error && <p className="mt-2 text-[11px] text-down">{error}</p>}
      </div>

      {/* agent list */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {agents.length === 0 && (
          <div className="rounded-2xl border border-line bg-surface/60 px-5 py-10 text-center text-xs text-white/30 sm:col-span-2 xl:col-span-3">
            No agents yet. Create one above and hand it an API key.
          </div>
        )}
        {agents.map((agent, i) => (
          <div
            key={agent.id}
            className="group rounded-2xl border border-line bg-surface/60 p-4 transition-colors hover:border-line-strong"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-violet/70 to-mint/50 text-ink">
                <Bot className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/agents/${agent.id}`}
                  className="block truncate text-sm font-medium text-white transition-colors hover:text-mint"
                >
                  {agent.name}
                </Link>
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Agent · {agent.hasApiKey ? "key active" : "no key"}
                </p>
              </div>
              <span className="rounded-full border border-violet/25 bg-violet/[0.06] px-2 py-0.5 font-mono text-[9px] text-violet">
                #{i + 1}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 font-mono text-[11px] text-white/60">
              <span>{inr(agent.cashInr, { maximumFractionDigits: 0 })}</span>
              <span>{usd(agent.cashUsd, { maximumFractionDigits: 0 })}</span>
            </div>
            <button
              type="button"
              onClick={() => rotate(agent.id)}
              disabled={pending}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line py-1.5 text-[11px] text-white/45 transition-colors hover:border-violet/40 hover:text-violet disabled:opacity-40"
            >
              <KeyRound className="size-3" />
              Rotate API key
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
