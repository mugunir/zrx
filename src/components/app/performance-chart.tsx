"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChangePill } from "@/components/ui/badge";
import {
  PORTFOLIO_SERIES,
  PORTFOLIO_SERIES_WEEK,
  PORTFOLIO_SERIES_YEAR,
} from "@/lib/mock/market";
import { cn, inr } from "@/lib/utils";

const TIMEFRAMES = ["1D", "1W", "1M", "3M", "1Y", "ALL"] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

const SERIES: Record<Timeframe, number[]> = {
  "1D": PORTFOLIO_SERIES,
  "1W": PORTFOLIO_SERIES_WEEK,
  "1M": PORTFOLIO_SERIES,
  "3M": PORTFOLIO_SERIES_WEEK,
  "1Y": PORTFOLIO_SERIES_YEAR,
  ALL: [...PORTFOLIO_SERIES_YEAR].reverse(),
};

const W = 640;
const H = 200;

function buildPath(data: number[]) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((d - min) / range) * (H - 16) - 8;
    return [x, y] as const;
  });
  const line = pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  return { line, area: `${line} L${W},${H} L0,${H} Z` };
}

export function PerformanceChart({
  equityInr,
  dayPct,
  series,
}: {
  equityInr: number;
  dayPct: number;
  series?: number[];
}) {
  const [tf, setTf] = useState<Timeframe>("1M");
  const reduce = useReducedMotion();
  const active =
    series && series.length > 1 ? series : SERIES[tf];
  const { line, area } = buildPath(active);

  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
            Portfolio performance
          </p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="font-mono text-2xl font-semibold tracking-tight text-white">
              {inr(equityInr, { maximumFractionDigits: 0 })}
            </span>
            <ChangePill value={dayPct} />
          </div>
        </div>
        <div className="flex gap-0.5 rounded-lg border border-line bg-black/20 p-1">
          {TIMEFRAMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTf(t)}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[10px] transition-colors",
                t === tf
                  ? "bg-white/[0.08] text-white"
                  : "text-white/35 hover:text-white/70",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-[200px] w-full"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="perf-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3df5c0" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3df5c0" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={0}
              x2={W}
              y1={H * f}
              y2={H * f}
              stroke="rgba(255,255,255,0.04)"
              strokeDasharray="4 6"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <motion.path
            key={`${tf}-area`}
            d={area}
            fill="url(#perf-area)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          />
          <motion.path
            key={tf}
            d={line}
            stroke="#3df5c0"
            strokeWidth={2}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <span className="absolute right-1 top-1 size-1.5 animate-pulse-dot rounded-full bg-mint" />
      </div>

      <div className="mt-3 flex justify-between font-mono text-[9px] uppercase tracking-wider text-white/20">
        <span>Open</span>
        <span>Midday</span>
        <span>Close</span>
      </div>
    </div>
  );
}
