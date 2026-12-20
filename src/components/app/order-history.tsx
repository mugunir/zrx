"use client";

import { useMemo, useState } from "react";
import { Download, Pencil, Search } from "lucide-react";
import { AmendOrderDialog } from "@/components/app/amend-order-dialog";
import type { OrderHistoryRow } from "@/lib/data/orders";
import { cn, money, timeAgo } from "@/lib/utils";

const TABS = ["all", "filled", "open", "cancelled"] as const;
type Tab = (typeof TABS)[number];

const STATUS_STYLES: Record<OrderHistoryRow["status"], string> = {
  open: "border-amber/25 bg-amber/[0.06] text-amber",
  partially_filled: "border-violet/25 bg-violet/[0.06] text-violet",
  filled: "border-mint/25 bg-mint/[0.06] text-mint",
  cancelled: "border-line bg-white/[0.03] text-white/30",
  rejected: "border-down/25 bg-down/[0.06] text-down",
};

export function OrderHistory({ orders }: { orders: OrderHistoryRow[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<OrderHistoryRow | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (tab === "all" || o.status === tab) &&
        (!q || o.symbol.toLowerCase().includes(q) || o.name.toLowerCase().includes(q)),
    );
  }, [orders, tab, query]);

  function exportCsv() {
    const header = [
      "symbol",
      "side",
      "type",
      "qty",
      "filledQty",
      "limitPrice",
      "avgFillPrice",
      "status",
      "currency",
      "createdAt",
    ];
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.symbol,
          r.side,
          r.type,
          r.qty,
          r.filledQty,
          r.limitPrice ?? "",
          r.avgFillPrice ?? "",
          r.status,
          r.currency,
          r.createdAt,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "zrx-orders.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex gap-1 rounded-lg border border-line bg-black/20 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[10px] uppercase tracking-wider transition-colors",
                t === tab
                  ? "bg-white/[0.08] text-white"
                  : "text-white/35 hover:text-white/70",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-8 min-w-0 items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 text-white/30 transition-colors focus-within:border-mint/30">
            <Search className="size-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter symbol…"
              className="h-full w-32 bg-transparent text-xs text-white/80 outline-none placeholder:text-white/30 sm:w-40"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] text-white/50 transition-colors hover:border-mint/40 hover:text-mint disabled:opacity-40"
          >
            <Download className="size-3.5" />
            CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-y border-line text-[10px] uppercase tracking-[0.14em] text-white/30">
              <th className="px-5 py-2.5 font-medium">Instrument</th>
              <th className="px-3 py-2.5 font-medium">Side</th>
              <th className="px-3 py-2.5 font-medium">Type</th>
              <th className="px-3 py-2.5 text-right font-medium">Qty</th>
              <th className="px-3 py-2.5 text-right font-medium">Price</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-5 py-2.5 text-right font-medium">When</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-xs text-white/30">
                  No orders here yet. Place a paper order from Markets or the
                  dashboard.
                </td>
              </tr>
            )}
            {rows.map((order) => (
              <tr
                key={order.id}
                className="border-b border-line/60 text-[13px] transition-colors last:border-0 hover:bg-white/[0.02]"
              >
                <td className="px-5 py-3">
                  <p className="font-mono text-[12px] text-white/90">
                    {order.symbol}
                  </p>
                  <p className="text-[10px] text-white/30">{order.name}</p>
                </td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                      order.side === "buy"
                        ? "bg-up/10 text-up"
                        : "bg-down/10 text-down",
                    )}
                  >
                    {order.side}
                  </span>
                </td>
                <td className="px-3 py-3 text-[11px] uppercase text-white/40">
                  {order.type.replace("_", "-")}
                </td>
                <td className="px-3 py-3 text-right font-mono text-white/60">
                  {order.qty}
                </td>
                <td className="px-3 py-3 text-right font-mono text-white/80">
                  {order.avgFillPrice != null
                    ? money(order.avgFillPrice, order.currency)
                    : order.limitPrice != null
                      ? money(order.limitPrice, order.currency)
                      : order.triggerPrice != null
                        ? `T ${money(order.triggerPrice, order.currency)}`
                        : "—"}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                        STATUS_STYLES[order.status],
                      )}
                    >
                      {order.status.replace("_", " ")}
                    </span>
                    {order.status === "open" && order.type === "limit" && (
                      <button
                        type="button"
                        onClick={() => setEditing(order)}
                        aria-label={`Edit ${order.symbol} order`}
                        className="flex size-5 items-center justify-center rounded text-white/25 transition-colors hover:bg-white/[0.05] hover:text-white"
                      >
                        <Pencil className="size-3" />
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3 text-right font-mono text-[10px] text-white/25">
                  {timeAgo(order.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <AmendOrderDialog
          order={{
            id: editing.id,
            symbol: editing.symbol,
            side: editing.side,
            qty: editing.qty,
            limitPrice: editing.limitPrice,
            currency: editing.currency,
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
