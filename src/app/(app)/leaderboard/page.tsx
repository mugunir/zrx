import { Flame } from "lucide-react";
import { LeaderboardTable } from "@/components/app/leaderboard-table";
import { PlayerAvatar } from "@/components/app/player-avatar";
import { getLeaderboard } from "@/lib/data/leaderboard";
import { getSeasonStandings, getSeasonHistory, seasonDaysLeft } from "@/lib/data/seasons";
import { requireViewer } from "@/lib/auth/viewer";
import { cn, inr } from "@/lib/utils";

export const metadata = { title: "Leaderboard" };

const dateFmt = (date: Date) =>
  date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default async function LeaderboardPage() {
  await requireViewer();
  const [players, seasonData, history] = await Promise.all([
    getLeaderboard(),
    getSeasonStandings(),
    getSeasonHistory(),
  ]);

  const daysLeft = seasonData
    ? seasonDaysLeft(seasonData.season.endsAt)
    : 0;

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

      {seasonData && (
        <>
          <div className="relative overflow-hidden rounded-2xl border border-violet/25 bg-gradient-to-r from-violet/[0.09] via-surface to-mint/[0.05] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl border border-violet/30 bg-violet/10 text-violet">
                  <Flame className="size-4" />
                </span>
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium text-white">
                    {seasonData.season.name}
                    <span className="rounded-full border border-mint/25 bg-mint/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wider text-mint">
                      active
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/35">
                    {dateFmt(seasonData.season.startsAt)} →{" "}
                    {dateFmt(seasonData.season.endsAt)} · {daysLeft} days left ·{" "}
                    {seasonData.rows.length} players
                  </p>
                </div>
              </div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/25">
                returns from season start
              </p>
            </div>
          </div>

          <LeaderboardTable
            players={seasonData.rows}
            title={`${seasonData.season.name} standings`}
            subtitle="Ranked by return since the season opened"
          />
        </>
      )}

      <div className="flex items-center justify-between pt-2">
        <h2 className="text-sm font-medium text-white">All-time</h2>
        <span className="text-[10px] uppercase tracking-wider text-white/25">
          since inception
        </span>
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

      {history.length > 0 && (
        <>
          <div className="flex items-center justify-between pt-2">
            <h2 className="text-sm font-medium text-white">Past seasons</h2>
            <span className="text-[10px] uppercase tracking-wider text-white/25">
              hall of fame
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {history.map((season) => (
              <div
                key={season.id}
                className="rounded-2xl border border-line bg-surface/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-medium text-white">
                    {season.name}
                  </p>
                  <span className="rounded-full border border-line bg-white/[0.03] px-2 py-0.5 text-[9px] uppercase tracking-wider text-white/30">
                    ended
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-white/30">
                  {dateFmt(new Date(season.startsAt))} →{" "}
                  {dateFmt(new Date(season.endsAt))}
                </p>
                <div className="mt-3 space-y-1.5">
                  {season.standings.length === 0 && (
                    <p className="text-[10px] text-white/25">
                      No frozen standings.
                    </p>
                  )}
                  {season.standings.map((entry, i) => (
                    <div
                      key={entry.name}
                      className="flex items-center gap-2 text-[11px]"
                    >
                      <span className="w-4 font-mono text-white/25">
                        {i + 1}
                      </span>
                      <span className="flex-1 truncate text-white/70">
                        {entry.name}
                      </span>
                      <span
                        className={cn(
                          "font-mono",
                          entry.returnPct >= 0 ? "text-up" : "text-down",
                        )}
                      >
                        {entry.returnPct >= 0 ? "+" : ""}
                        {entry.returnPct.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
