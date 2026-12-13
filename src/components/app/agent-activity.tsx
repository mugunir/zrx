import Link from "next/link";
import { Bot } from "lucide-react";
import { timeAgo } from "@/lib/utils";

export type AgentEventRow = {
  id: string;
  agent: string;
  action: string;
  detail: string;
  time: string;
  tone: "up" | "down" | "neutral";
};

const TONE = {
  up: "text-up",
  down: "text-down",
  neutral: "text-white/50",
} as const;

export function AgentActivity({ events }: { events: AgentEventRow[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="text-sm font-medium text-white">Agent activity</h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            What the bots did recently
          </p>
        </div>
        <Link
          href="/leaderboard"
          className="text-[11px] text-violet/80 transition-colors hover:text-violet"
        >
          Manage agents →
        </Link>
      </div>
      <div className="divide-y divide-line/60 border-t border-line">
        {events.length === 0 && (
          <div className="px-5 py-8 text-center text-xs text-white/30">
            Your agents haven&apos;t traded yet. Give them an API key and let
            them loose.
          </div>
        )}
        {events.map((event) => (
          <div
            key={event.id}
            className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]"
          >
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet/30 to-mint/20 text-violet">
              <Bot className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-white/80">
                <span className="font-medium text-white">{event.agent}</span>{" "}
                <span className={TONE[event.tone]}>{event.action}</span>
              </p>
              <p className="font-mono text-[10px] text-white/35">
                {event.detail}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[9px] text-white/20">
              {timeAgo(event.time)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
