import Link from "next/link";
import { CancelOrderButton } from "@/components/app/cancel-order-button";
import { cn, money, timeAgo } from "@/lib/utils";

export type OpenOrderRow = {
  id: string;
  side: "buy" | "sell";
  symbol: string;
  qty: number;
  type: "market" | "limit" | "sl" | "sl_m";
  limit: number | null;
  currency: "INR" | "USD";
  status: string;
  placed: string | Date;
};

export function OpenOrders({ orders }: { orders: OpenOrderRow[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="text-sm font-medium text-white">Open orders</h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            Waiting on the tape
          </p>
        </div>
        <span className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-white/40">
          {orders.length}
        </span>
      </div>

      <div className="divide-y divide-line/60 border-t border-line">
        {orders.length === 0 && (
          <div className="px-5 py-8 text-center text-xs text-white/30">
            No resting orders. Limit orders you place will show up here.
          </div>
        )}
        {orders.map((order) => (
          <div
            key={order.id}
            className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]"
          >
            <span
              className={cn(
                "w-12 rounded-md px-1.5 py-0.5 text-center text-[10px] font-semibold uppercase tracking-wider",
                order.side === "buy"
                  ? "bg-up/10 text-up"
                  : "bg-down/10 text-down",
              )}
            >
              {order.side}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[12px] text-white/85">
                {order.symbol}
              </p>
              <p className="text-[10px] text-white/30">
                {order.qty} · {order.type}
                {order.limit ? ` @ ${money(order.limit, order.currency)}` : ""}{" "}
                · {timeAgo(order.placed)}
              </p>
            </div>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                order.status === "open"
                  ? "border-amber/25 bg-amber/[0.06] text-amber"
                  : "border-violet/25 bg-violet/[0.06] text-violet",
              )}
            >
              {order.status.replace("_", " ")}
            </span>
            <CancelOrderButton orderId={order.id} symbol={order.symbol} />
          </div>
        ))}
      </div>

      <div className="border-t border-line px-5 py-3">
        <Link
          href="/orders"
          className="text-[11px] text-white/35 transition-colors hover:text-white"
        >
          Order history →
        </Link>
      </div>
    </div>
  );
}
