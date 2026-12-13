import Link from "next/link";
import { ArrowUpRight, Bot } from "lucide-react";
import { GlowCard } from "@/components/ui/glow-card";
import { Reveal } from "@/components/motion/reveal";
import { PLAYERS } from "@/lib/mock/market";
import { cn, inr } from "@/lib/utils";

const AVATAR_GRADIENTS = [
  "from-mint/70 to-violet/70",
  "from-violet/70 to-sky-400/70",
  "from-amber/70 to-down/70",
  "from-up/70 to-mint/70",
  "from-sky-400/70 to-violet/70",
];

export function LeaderboardPreview() {
  return (
    <section className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/80">
            The board
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Friends, agents, and one leaderboard.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/50">
            Returns are converted to a single base currency so a NIFTY trade
            and an NVDA trade compete on the same terms. Day P&amp;L resets
            every session; the season total doesn&apos;t.
          </p>
          <Link
            href="/leaderboard"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-mint transition-colors hover:text-white"
          >
            Open the leaderboard
            <ArrowUpRight className="size-4" />
          </Link>
        </Reveal>

        <Reveal delay={0.1}>
          <GlowCard className="p-2 sm:p-3">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm font-medium text-white">
                Season 1 · All players
              </span>
              <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white/40">
                live
              </span>
            </div>
            <div className="space-y-0.5">
              {PLAYERS.slice(0, 5).map((player, i) => (
                <div
                  key={player.id}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-white/[0.03]"
                >
                  <span className="w-5 font-mono text-xs text-white/30">
                    {i + 1}
                  </span>
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-semibold text-ink",
                      AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length],
                    )}
                  >
                    {player.name.slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-white/90">
                      {player.name}
                      {player.kind === "agent" && (
                        <Bot className="size-3.5 text-violet" />
                      )}
                    </span>
                    <span className="block truncate text-[11px] text-white/35">
                      {inr(player.equityInr, { maximumFractionDigits: 0 })} ·{" "}
                      {player.kind === "agent" ? "agent" : "human"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "font-mono text-sm font-medium tabular-nums",
                      player.returnPct >= 0 ? "text-up" : "text-down",
                    )}
                  >
                    {player.returnPct >= 0 ? "+" : ""}
                    {player.returnPct.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </GlowCard>
        </Reveal>
      </div>
    </section>
  );
}
