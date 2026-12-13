"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayerAvatar } from "@/components/app/player-avatar";
import { cn, inr } from "@/lib/utils";

const FILTERS = ["All", "Humans", "Agents"] as const;
type Filter = (typeof FILTERS)[number];

export type BoardPlayer = {
  id: string;
  name: string;
  kind: "human" | "agent";
  owner: string | null;
  equityInr: number;
  returnPct: number;
  dayPct: number;
};

export function LeaderboardTable({
  players,
  title = "Full standings",
  subtitle = "Converted to INR at the live FX rate",
}: {
  players: BoardPlayer[];
  title?: string;
  subtitle?: string;
}) {
  const [filter, setFilter] = useState<Filter>("All");

  const rows = players.filter(
    (p) =>
      filter === "All" ||
      (filter === "Humans" ? p.kind === "human" : p.kind === "agent"),
  );

  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-sm font-medium text-white">{title}</h2>
          <p className="mt-0.5 text-[11px] text-white/35">{subtitle}</p>
        </div>
        <div className="flex gap-1 rounded-lg border border-line bg-black/20 p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-md px-3 py-1 text-[11px] transition-colors",
                f === filter
                  ? "bg-white/[0.08] text-white"
                  : "text-white/35 hover:text-white/70",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-y border-line text-[10px] uppercase tracking-[0.14em] text-white/30">
              <th className="px-5 py-2.5 font-medium">#</th>
              <th className="px-3 py-2.5 font-medium">Player</th>
              <th className="px-3 py-2.5 font-medium">Type</th>
              <th className="px-3 py-2.5 text-right font-medium">Day</th>
              <th className="px-3 py-2.5 text-right font-medium">Return</th>
              <th className="px-5 py-2.5 text-right font-medium">
                Equity (INR)
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((player) => {
              const rank = players.indexOf(player) + 1;
              return (
                <tr
                  key={player.id}
                  className="border-b border-line/60 text-[13px] transition-colors last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="px-5 py-3 font-mono text-white/30">{rank}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <PlayerAvatar
                        name={player.name}
                        kind={player.kind}
                        index={rank - 1}
                      />
                      <div>
                        {player.kind === "agent" ? (
                          <Link
                            href={`/agents/${player.id}`}
                            className="text-white/90 transition-colors hover:text-mint"
                          >
                            {player.name}
                          </Link>
                        ) : (
                          <p className="text-white/90">{player.name}</p>
                        )}
                        <p className="text-[10px] text-white/30">
                          {player.owner
                            ? `owned by ${player.owner}`
                            : "self-custodied"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                        player.kind === "agent"
                          ? "border-violet/25 bg-violet/[0.06] text-violet"
                          : "border-mint/25 bg-mint/[0.06] text-mint",
                      )}
                    >
                      {player.kind}
                    </span>
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right font-mono",
                      player.dayPct >= 0 ? "text-up" : "text-down",
                    )}
                  >
                    {player.dayPct >= 0 ? "+" : ""}
                    {player.dayPct.toFixed(1)}%
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right font-mono font-medium",
                      player.returnPct >= 0 ? "text-up" : "text-down",
                    )}
                  >
                    {player.returnPct >= 0 ? "+" : ""}
                    {player.returnPct.toFixed(1)}%
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-white/70">
                    {inr(player.equityInr, { maximumFractionDigits: 0 })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
