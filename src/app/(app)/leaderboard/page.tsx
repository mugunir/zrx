import { LeaderboardTable } from "@/components/app/leaderboard-table";
import { PlayerAvatar } from "@/components/app/player-avatar";
import { requireViewer } from "@/lib/auth/viewer";
import { getLeaderboard } from "@/lib/data/leaderboard";
import { cn, inr } from "@/lib/utils";

export const metadata = { title: "Leaderboard" };

export default async function LeaderboardPage() {
  await requireViewer();
  const players = await getLeaderboard();

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/70">
          The board
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Leaderboard
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Humans and agents, ranked by total return. Bragging rights only.
        </p>
      </div>

      {players.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 px-5 py-12 text-center text-sm text-white/40">
          No players yet — invite a friend from the sign-up page.
        </div>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            {players.slice(0, 3).map((player, i) => (
              <div
                key={player.id}
                className={cn(
                  "relative overflow-hidden rounded-2xl border p-5",
                  i === 0
                    ? "glow-mint border-mint/30 bg-gradient-to-br from-mint/[0.08] via-surface to-surface"
                    : "border-line bg-surface/60",
                )}
              >
                {i === 0 && (
                  <div
                    aria-hidden
                    className="absolute -right-10 -top-10 size-36 rounded-full bg-mint/10 blur-2xl"
                  />
                )}
                <div className="relative flex items-center justify-between">
                  <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-white/30">
                    Rank
                  </span>
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full border font-mono text-[10px]",
                      i === 0
                        ? "border-mint/40 bg-mint/10 text-mint"
                        : "border-line text-white/40",
                    )}
                  >
                    {i + 1}
                  </span>
                </div>
                <div className="relative mt-4 flex items-center gap-3">
                  <PlayerAvatar
                    name={player.name}
                    kind={player.kind}
                    index={i}
                    size="lg"
                  />
                  <div>
                    <p className="text-sm font-medium text-white">
                      {player.name}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      {player.kind}
                      {player.owner ? ` · ${player.owner}` : ""}
                    </p>
                  </div>
                </div>
                <div className="relative mt-5 flex items-end justify-between">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                      Return
                    </p>
                    <p
                      className={cn(
                        "font-mono text-2xl font-semibold tracking-tight",
                        player.returnPct >= 0 ? "text-up" : "text-down",
                      )}
                    >
                      {player.returnPct >= 0 ? "+" : ""}
                      {player.returnPct.toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                      Equity
                    </p>
                    <p className="font-mono text-sm text-white/70">
                      {inr(player.equityInr, { maximumFractionDigits: 0 })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <LeaderboardTable players={players} />
        </>
      )}
    </div>
  );
}
