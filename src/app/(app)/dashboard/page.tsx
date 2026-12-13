import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { StatCard } from "@/components/app/stat-card";
import { PerformanceChart } from "@/components/app/performance-chart";
import { MarketPulse } from "@/components/app/market-pulse";
import { PositionsTable } from "@/components/app/positions-table";
import { OpenOrders } from "@/components/app/open-orders";
import { AgentActivity } from "@/components/app/agent-activity";
import { WatchlistCard } from "@/components/app/watchlist-card";
import { GttOrders } from "@/components/app/gtt-orders";
import { QuickOrder } from "@/components/app/quick-order";
import { requireViewer } from "@/lib/auth/viewer";
import { getDashboardData } from "@/lib/data/portfolio";
import { getTradableInstruments } from "@/lib/data/markets";
import { spark } from "@/lib/mock/market";
import { inr } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const viewer = await requireViewer();
  const [data, tradable] = await Promise.all([
    getDashboardData(viewer.player.id),
    getTradableInstruments(),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/70">
            Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Welcome back, {viewer.player.name}
          </h1>
          <p className="mt-1 text-[13px] text-white/40">
            All four exchanges, two wallets, one arena.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="#quick-order"
            className={buttonVariants({ variant: "secondary", size: "md" })}
          >
            <Plus className="size-4" />
            New order
          </Link>
          <Link href="/leaderboard" className={buttonVariants({ size: "md" })}>
            New agent
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total equity"
          value={Math.round(data.equityInr)}
          currency="INR"
          locale="en-IN"
          change={data.dayPct}
          hint="INR + USD wallets, FX-adjusted"
          spark={spark("equity", 24, 0.3)}
        />
        <StatCard
          label="Day P&L"
          value={Math.round(data.dayPnlInr)}
          currency="INR"
          change={data.dayPct}
          hint="Since previous close"
          spark={spark("daypnl", 24, 0.15)}
          tone="up"
        />
        <StatCard
          label="Cash · INR"
          value={Math.round(data.cashInr)}
          currency="INR"
          hint="Ready to deploy"
          spark={spark("cashinr", 24)}
          tone="amber"
        />
        <StatCard
          label="Cash · USD"
          value={Math.round(data.cashUsd)}
          currency="USD"
          locale="en-US"
          hint={`≈ ${inr(data.cashUsd * data.fx, { maximumFractionDigits: 0 })} @ ${data.fx.toFixed(2)}`}
          spark={spark("cashusd", 24, -0.05)}
          tone="violet"
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <PerformanceChart
          equityInr={data.equityInr}
          dayPct={data.dayPct}
          series={data.equitySeries}
        />
        <MarketPulse />
      </div>

      <PositionsTable positions={data.positions} />

      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        <OpenOrders orders={data.openOrders} />
        <GttOrders rows={data.gtts} />
        <QuickOrder instruments={tradable} />
        <AgentActivity events={data.activity} />
        <WatchlistCard items={data.watchlist} />
      </div>
    </div>
  );
}
