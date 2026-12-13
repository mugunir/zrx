"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag, Play, Square } from "lucide-react";
import {
  endSeasonAction,
  startSeasonAction,
} from "@/app/actions/seasons";
import { cn } from "@/lib/utils";

export type SeasonItem = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  status: "active" | "upcoming" | "ended";
};

const STATUS_STYLES = {
  active: "border-mint/25 bg-mint/[0.06] text-mint",
  upcoming: "border-amber/25 bg-amber/[0.06] text-amber",
  ended: "border-line bg-white/[0.03] text-white/30",
} as const;

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function SeasonManager({ seasons }: { seasons: SeasonItem[] }) {
  const [name, setName] = useState("");
  const [days, setDays] = useState(30);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const active = seasons.find((s) => s.status === "active") ?? null;
  const placeholder = `Season ${seasons.length + 1}`;

  function start() {
    startTransition(async () => {
      const result = await startSeasonAction({
        name: name.trim() || placeholder,
        days,
      });
      setMessage(
        result.ok
          ? { ok: true, text: result.message ?? "Season started." }
          : { ok: false, text: result.error ?? "Failed." },
      );
      if (result.ok) {
        setName("");
        router.refresh();
      }
    });
  }

  function end(seasonId: string) {
    startTransition(async () => {
      const result = await endSeasonAction(seasonId);
      setMessage(
        result.ok
          ? { ok: true, text: result.message ?? "Season ended." }
          : { ok: false, text: result.error ?? "Failed." },
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex items-center gap-2">
          <Play className="size-4 text-mint" />
          <h2 className="text-sm font-medium text-white">Start a season</h2>
        </div>
        <p className="mt-1 text-[11px] text-white/35">
          Captures every player&apos;s current equity as the return baseline.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={placeholder}
            className="h-9 w-48 rounded-lg border border-line bg-white/[0.02] px-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-mint/40"
          />
          <label className="flex h-9 items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-white/45">
            Length
            <input
              type="number"
              min={1}
              max={365}
              value={days}
              onChange={(e) =>
                setDays(Math.max(1, Math.min(365, Number(e.target.value) || 30)))
              }
              className="w-14 bg-transparent text-center font-mono text-sm text-white outline-none"
            />
            days
          </label>
          <button
            type="button"
            onClick={start}
            disabled={pending}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-mint px-4 text-xs font-semibold text-ink transition-all hover:bg-[#5fffcb] hover:shadow-[0_0_24px_-6px_rgba(61,245,192,0.6)] disabled:opacity-40"
          >
            <Flag className="size-3.5" />
            Start season
          </button>
        </div>
        {message && (
          <p
            className={cn(
              "mt-3 text-[11px]",
              message.ok ? "text-up" : "text-down",
            )}
          >
            {message.text}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-surface/60">
        <div className="px-5 py-4">
          <h2 className="text-sm font-medium text-white">Seasons</h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            {seasons.length} total{active ? ` · ${active.name} active` : ""}
          </p>
        </div>
        <div className="divide-y divide-line/60 border-t border-line">
          {seasons.length === 0 && (
            <div className="px-5 py-8 text-center text-xs text-white/30">
              No seasons yet. Start the first one above.
            </div>
          )}
          {seasons.map((season) => (
            <div
              key={season.id}
              className="flex flex-wrap items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]"
            >
              <span className="flex size-8 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-violet">
                <Flag className="size-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-white/85">{season.name}</p>
                <p className="text-[10px] text-white/30">
                  {dateFmt(season.startsAt)} → {dateFmt(season.endsAt)}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                  STATUS_STYLES[season.status],
                )}
              >
                {season.status}
              </span>
              {season.status === "active" && (
                <button
                  type="button"
                  onClick={() => end(season.id)}
                  disabled={pending}
                  className="flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-[11px] text-white/45 transition-colors hover:border-down/40 hover:text-down disabled:opacity-40"
                >
                  <Square className="size-3" />
                  End
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
