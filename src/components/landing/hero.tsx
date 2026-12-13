"use client";

import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { buttonVariants } from "@/components/ui/button";
import { ChangePill, MarketBadge } from "@/components/ui/badge";
import { spark } from "@/lib/mock/market";
import { money } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
};

function TerminalChart() {
  const reduce = useReducedMotion();
  const data = spark("zrx-hero-chart", 44, 0.4);
  const W = 340;
  const H = 100;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((d - min) / range) * (H - 10) - 5;
    return [x, y] as const;
  });
  const line = pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-24 w-full"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="hero-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3df5c0" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#3df5c0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d={`${line} L${W},${H} L0,${H} Z`}
        fill="url(#hero-area)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4, delay: 0.9 }}
      />
      <motion.path
        d={line}
        stroke="#3df5c0"
        strokeWidth={2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.8, ease: "easeOut", delay: 0.35 }}
      />
    </svg>
  );
}

function TerminalMock() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      {/* glow behind the card */}
      <div
        aria-hidden
        className="absolute -inset-8 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_center,rgba(61,245,192,0.14),transparent_65%)] blur-2xl"
      />

      <div className="glass edge-light relative rounded-2xl p-5 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)]">
        {/* window chrome */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-white/10" />
            <span className="size-2.5 rounded-full bg-white/10" />
            <span className="size-2.5 rounded-full bg-white/10" />
          </div>
          <span className="font-mono text-[10px] tracking-wider text-white/30">
            zrx://terminal
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-mint/25 bg-mint/[0.07] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-mint">
            <span className="size-1 animate-pulse-dot rounded-full bg-mint" />
            live
          </span>
        </div>

        {/* portfolio value */}
        <div className="mt-5">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/35">
            Portfolio value
          </p>
          <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="font-mono text-[28px] font-semibold leading-none tracking-tight text-white">
              ₹24,86,300
            </span>
            <span className="font-mono text-xs text-white/40">$18,420</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <ChangePill value={0.8} />
            <span className="text-[11px] text-white/35">today</span>
          </div>
        </div>

        {/* chart */}
        <div className="mt-3 -mx-1 rounded-xl border border-white/[0.04] bg-black/20 px-1 py-1">
          <TerminalChart />
        </div>

        {/* positions */}
        <div className="mt-4 space-y-1">
          {[
            { sym: "RELIANCE.NS", mkt: "NSE" as const, qty: 120, ltp: 1486.2, ccy: "INR" as const, pnl: 6.0 },
            { sym: "NVDA", mkt: "NASDAQ" as const, qty: 22, ltp: 214.85, ccy: "USD" as const, pnl: 13.9 },
          ].map((p) => (
            <div
              key={p.sym}
              className="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-2">
                <MarketBadge market={p.mkt} />
                <span className="font-mono text-xs text-white/80">{p.sym}</span>
                <span className="text-[10px] text-white/30">× {p.qty}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-white/60">
                  {money(p.ltp, p.ccy)}
                </span>
                <span className="font-mono text-[11px] text-up">
                  +{p.pnl.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* order ticket */}
        <div className="mt-4 rounded-xl border border-line bg-white/[0.02] p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-up/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-up">
                Buy
              </span>
              <span className="font-mono text-xs text-white/80">RELIANCE.NS</span>
            </div>
            <span className="rounded-md border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white/35">
              market
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex flex-1 items-center justify-between rounded-lg border border-line bg-black/20 px-2.5 py-1.5 font-mono text-xs text-white/65">
              <span className="text-white/30">qty</span>
              <span>10</span>
            </div>
            <div className="flex flex-1 items-center justify-between rounded-lg border border-line bg-black/20 px-2.5 py-1.5 font-mono text-xs text-white/65">
              <span className="text-white/30">est.</span>
              <span>₹14,862</span>
            </div>
          </div>
          <button
            type="button"
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-mint py-2 text-xs font-semibold text-ink transition-all hover:bg-[#5fffcb] hover:shadow-[0_0_28px_-6px_rgba(61,245,192,0.7)]"
          >
            Place paper order
            <ArrowUpRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* floating agent card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.8, ease: EASE }}
        className="absolute -right-3 -top-5 hidden animate-float sm:block"
      >
        <div className="glass rounded-xl px-3.5 py-2.5 shadow-xl">
          <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-white/35">
            Agent P&amp;L
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <span className="text-xs font-medium text-white">SubQ-Alpha</span>
            <span className="font-mono text-xs font-semibold text-up">
              +16.2%
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function Hero() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden pt-32 pb-14 sm:pt-40 sm:pb-20">
      {/* backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-grid mask-radial opacity-70" />
        <div className="absolute -left-40 -top-40 size-[520px] animate-float-slow rounded-full bg-mint/[0.07] blur-[120px]" />
        <div className="absolute -right-32 top-24 size-[460px] animate-float rounded-full bg-violet/[0.08] blur-[120px]" />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <motion.div
          variants={container}
          initial={reduce ? false : "hidden"}
          animate="show"
          className="max-w-xl"
        >
          <motion.div variants={item}>
            <span className="inline-flex items-center gap-2 rounded-full border border-mint/25 bg-mint/[0.06] px-3 py-1.5 text-[11px] font-medium text-mint">
              <Radio className="size-3" />
              Paper trading arena · NSE · BSE · NYSE · NASDAQ
            </span>
          </motion.div>

          <motion.h1
            variants={item}
            className="mt-6 text-5xl font-semibold leading-[0.98] tracking-[-0.035em] text-white sm:text-6xl lg:text-[68px]"
          >
            Trade the world.
            <br />
            <span className="text-gradient">Risk nothing.</span>
          </motion.h1>

          <motion.p
            variants={item}
            className="mt-6 max-w-lg text-base leading-relaxed text-white/55 sm:text-lg"
          >
            Real markets, virtual cash. Compete with friends and their agents
            across India and the US, on a trading floor that never touches real
            money.
          </motion.p>

          <motion.div
            variants={item}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/dashboard"
              className={buttonVariants({ size: "lg" })}
            >
              Start trading free
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href="/leaderboard"
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              View leaderboard
            </Link>
          </motion.div>

          <motion.div
            variants={item}
            className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-white/35"
          >
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-up" />
              ₹10,00,000 + $100,000 starting capital
            </span>
            <span>No card · No KYC · No risk</span>
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.25, ease: EASE }}
        >
          <TerminalMock />
        </motion.div>
      </div>
    </section>
  );
}
