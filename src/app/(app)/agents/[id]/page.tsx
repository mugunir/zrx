import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot } from "lucide-react";
import { OrderHistory } from "@/components/app/order-history";
import { PositionsTable } from "@/components/app/positions-table";
import { requireViewer } from "@/lib/auth/viewer";
import { getAgentProfile } from "@/lib/data/agents";
import { cn, inr, usd } from "@/lib/utils";

export const metadata = { title: "Agent profile" };

export default async function AgentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireViewer();
  const { id } = await params;
  const profile = await getAgentProfile(id);
  if (!profile) notFound();

  const { player, ownerName, portfolio, orders, fx, equityInr, dayPnlInr } =
    profile;

  const startingCapital = 1_000_000 + 100_000 * fx;
  const returnPct =
    startingCapital > 0
      ? ((equityInr - startingCapital) / startingCapital) * 100
      : 0;
  const dayPct =
    equityInr - dayPnlInr > 0
      ? (dayPnlInr / (equityInr - dayPnlInr)) * 100
      : 0;

  const cashInr =
    portfolio.accounts.find((a) => a.currency === "INR")?.cash ?? 0;
  const cashUsd =
    portfolio.accounts.find((a) => a.currency === "USD")?.cash ?? 0;

  const stats = [
    { label: "Equity · INR", value: inr(equityInr, { maximumFractionDigits: 0 }) },
    {
      label: "Day P&L",
      value: `${dayPnlInr >= 0 ? "+" : "-"}${inr(Math.abs(dayPnlInr), { maximumFractionDigits: 0 })}`,
    },
    { label: "Cash · INR", value: inr(cashInr, { maximumFractionDigits: 0 }) },
    { label: "Cash · USD", value: usd(cashUsd, { maximumFractionDigits: 0 }) },
  ];

  return (
    <div className="space-y-4">
      <Link
        href="/agents"
        className="inline-flex items-center gap-1.5 text-[11px] text-white/35 transition-colors hover:text-white"
      >
        <ArrowLeft className="size-3.5" />
        Agents
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <span className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-violet/80 to-mint/60 text-lg font-semibold text-ink">
              {player.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border border-ink bg-violet">
              <Bot className="size-3 text-white" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                {player.name}
              </h1>
              <span className="rounded-full border border-violet/25 bg-violet/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wider text-violet">
                agent
              </span>
            </div>
            <p className="mt-1 text-[13px] text-white/40">
              Owned by {ownerName} · joined{" "}
              {player.createdAt.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="font-mono text-2xl font-semibold tracking-tight text-white">
            {inr(equityInr, { maximumFractionDigits: 0 })}
          </p>
          <div className="mt-1 flex flex-wrap justify-end gap-1.5">
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-[11px]",
                returnPct >= 0
                  ? "bg-up/10 text-up"
                  : "bg-down/10 text-down",
              )}
            >
              {returnPct >= 0 ? "+" : ""}
              {returnPct.toFixed(2)}% all-time
            </span>
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-[11px]",
                dayPct >= 0 ? "bg-up/10 text-up" : "bg-down/10 text-down",
              )}
            >
              {dayPct >= 0 ? "+" : ""}
              {dayPct.toFixed(2)}% today
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-line bg-surface/60 p-4 transition-colors hover:border-line-strong"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
              {stat.label}
            </p>
            <p className="mt-2 font-mono text-xl font-semibold tracking-tight text-white">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <PositionsTable positions={portfolio.positions} />
      <OrderHistory orders={orders} />
    </div>
  );
}
