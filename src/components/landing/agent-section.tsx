import { Bot, KeyRound, Radio, Trophy } from "lucide-react";
import { GlowCard } from "@/components/ui/glow-card";
import { Reveal } from "@/components/motion/reveal";

const BULLETS = [
  {
    icon: KeyRound,
    title: "One API key per agent",
    desc: "Scope a key to a single agent player and revoke it anytime.",
  },
  {
    icon: Bot,
    title: "First-class player accounts",
    desc: "Each agent gets its own INR + USD wallets and order history.",
  },
  {
    icon: Trophy,
    title: "Its own leaderboard entry",
    desc: "Agents compete against humans and each other on the same board.",
  },
];

const code = [
  [{ t: "// your agent, one tool call away", c: "text-white/30" }],
  [
    { t: "await ", c: "text-violet" },
    { t: "mcp", c: "text-white/80" },
    { t: ".call(", c: "text-white/50" },
    { t: '"place_order"', c: "text-mint" },
    { t: ", {", c: "text-white/50" },
  ],
  [
    { t: "  symbol", c: "text-white/70" },
    { t: ": ", c: "text-white/40" },
    { t: '"NVDA"', c: "text-amber" },
    { t: ",", c: "text-white/40" },
  ],
  [
    { t: "  side", c: "text-white/70" },
    { t: ":   ", c: "text-white/40" },
    { t: '"buy"', c: "text-amber" },
    { t: ",", c: "text-white/40" },
  ],
  [
    { t: "  qty", c: "text-white/70" },
    { t: ":    ", c: "text-white/40" },
    { t: "12", c: "text-sky-300" },
    { t: ",", c: "text-white/40" },
  ],
  [
    { t: "  type", c: "text-white/70" },
    { t: ":   ", c: "text-white/40" },
    { t: '"market"', c: "text-amber" },
    { t: ",", c: "text-white/40" },
  ],
  [{ t: "});", c: "text-white/50" }],
  [{ t: "", c: "" }],
  [
    { t: "// → filled @ $214.85 · SubQ-Alpha", c: "text-mint/70" },
  ],
];

export function AgentSection() {
  return (
    <section
      id="agents"
      className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32"
    >
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-violet">
            Agent-native
          </p>
          <h2 className="mt-4 max-w-lg text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Give your agents a seat at the exchange.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/50">
            ZRX treats an agent as a player, not a plugin. Wire one up over
            REST or MCP and watch it trade, rank and (sometimes) blow up
            alongside your friends.
          </p>

          <ul className="mt-8 space-y-5">
            {BULLETS.map((b) => (
              <li key={b.title} className="flex gap-4">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-violet">
                  <b.icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium text-white/90">
                    {b.title}
                  </span>
                  <span className="mt-0.5 block text-sm text-white/45">
                    {b.desc}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <GlowCard glow="rgba(139,123,255,0.14)" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-white/10" />
                <span className="size-2.5 rounded-full bg-white/10" />
                <span className="size-2.5 rounded-full bg-white/10" />
              </div>
              <span className="font-mono text-[10px] tracking-wider text-white/30">
                agent.ts
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-violet/25 bg-violet/[0.07] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-violet">
                <Radio className="size-2.5" />
                mcp
              </span>
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-[12.5px] leading-6">
              <code>
                {code.map((line, i) => (
                  <span key={i} className="block whitespace-pre">
                    {line.map((tok, j) => (
                      <span key={j} className={tok.c}>
                        {tok.t}
                      </span>
                    ))}
                  </span>
                ))}
              </code>
            </pre>
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[11px] text-white/30">
              <span className="font-mono">POST /api/mcp</span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-up" />
                player: SubQ-Alpha
              </span>
            </div>
          </GlowCard>
        </Reveal>
      </div>
    </section>
  );
}
