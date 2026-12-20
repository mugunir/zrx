import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ChangePill, MarketBadge } from "@/components/ui/badge";
import { PriceChart } from "@/components/app/price-chart";
import { OrderForm } from "@/components/app/order-ticket";
import { InstrumentAlerts } from "@/components/app/instrument-alerts";
import { requireViewer } from "@/lib/auth/viewer";
import { getInstrumentDetail } from "@/lib/data/markets";
import { getPlayerAlerts } from "@/lib/market-data/alerts";
import { money } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  return { title: decodeURIComponent(symbol) };
}

export default async function InstrumentPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const viewer = await requireViewer();
  const { symbol } = await params;
  const detail = await getInstrumentDetail(symbol);
  if (!detail) notFound();

  const alerts = await getPlayerAlerts(viewer.player.id, detail.id);

  const highs = detail.candles.map((c) => c.high);
  const lows = detail.candles.map((c) => c.low);

  return (
    <div className="space-y-4">
      <Link
        href="/markets"
        className="inline-flex items-center gap-1.5 text-[11px] text-white/35 transition-colors hover:text-white"
      >
        <ArrowLeft className="size-3.5" />
        Markets
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {detail.symbol}
            </h1>
            <MarketBadge market={detail.market} />
            <span className="rounded-full border border-line px-2 py-0.5 text-[9px] uppercase tracking-wider text-white/35">
              {detail.sector}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-white/40">{detail.name}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-2xl font-semibold tracking-tight text-white">
            {detail.price == null
              ? "—"
              : money(detail.price, detail.currency)}
          </p>
          <div className="mt-1 flex justify-end">
            {detail.changePct == null ? (
              <span className="text-[11px] text-white/25">no quote yet</span>
            ) : (
              <ChangePill value={detail.changePct} />
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-line bg-surface/60 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
              5-minute candles
            </p>
            <span className="font-mono text-[10px] text-white/20">
              {detail.candles.length} bars
            </span>
          </div>

          <div className="mt-2">
            {detail.candles.length > 0 ? (
              <PriceChart
                candles={detail.candles}
                currency={detail.currency}
              />
            ) : (
              <div className="flex h-[340px] items-center justify-center px-8 text-center text-xs text-white/25">
                No candles yet. This symbol gets charted once it&apos;s on a
                watchlist or traded, and the poller has run during a session.
              </div>
            )}
          </div>

          {detail.candles.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-5 border-t border-line pt-3 font-mono text-[10px] text-white/25">
              <span>
                high{" "}
                <span className="text-white/60">
                  {money(Math.max(...highs), detail.currency)}
                </span>
              </span>
              <span>
                low{" "}
                <span className="text-white/60">
                  {money(Math.min(...lows), detail.currency)}
                </span>
              </span>
              {detail.prevClose != null && (
                <span>
                  prev close{" "}
                  <span className="text-white/60">
                    {money(detail.prevClose, detail.currency)}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface/60 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-white">
                Trade {detail.symbol}
              </p>
              <MarketBadge market={detail.market} />
            </div>
            <div className="mt-3">
              <OrderForm
                instrument={{
                  symbol: detail.symbol,
                  name: detail.name,
                  market: detail.market,
                  currency: detail.currency,
                  price: detail.price,
                }}
              />
            </div>
          </div>

          <InstrumentAlerts
            instrumentId={detail.id}
            currency={detail.currency}
            currentPrice={detail.price}
            alerts={alerts.map(({ alert }) => ({
              id: alert.id,
              direction: alert.direction,
              price: Number(alert.price),
              status: alert.status,
            }))}
          />
        </div>
      </div>
    </div>
  );
}
