"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import { amendOrderAction, type TradeActionState } from "@/app/actions/trade";
import { cn, money } from "@/lib/utils";

export type AmendableOrder = {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  limitPrice: number | null;
  currency: "INR" | "USD";
};

export function AmendOrderDialog({
  order,
  onClose,
}: {
  order: AmendableOrder;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(order.qty);
  const [limit, setLimit] = useState(order.limitPrice ?? 0);
  const [state, setState] = useState<TradeActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit() {
    startTransition(async () => {
      const result = await amendOrderAction(order.id, {
        qty,
        limitPrice: limit,
      });
      setState(result);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal
      aria-label={`Edit order ${order.symbol}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-rise w-full max-w-sm rounded-2xl border border-line bg-[#0b1018] p-4 shadow-[0_32px_120px_-24px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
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
            <p className="font-mono text-[13px] text-white">{order.symbol}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-7 items-center justify-center rounded-md text-white/35 transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
              Quantity
            </p>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) =>
                setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))
              }
              className="h-9 w-full rounded-lg border border-line bg-white/[0.02] px-3 font-mono text-sm text-white outline-none focus:border-mint/40"
            />
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
              Limit price
            </p>
            <input
              type="number"
              min={0}
              step="0.01"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-line bg-white/[0.02] px-3 font-mono text-sm text-white outline-none focus:border-mint/40"
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[11px]">
          <span className="text-white/35">Order value</span>
          <span className="font-mono text-white/80">
            {money(qty * limit, order.currency)}
          </span>
        </div>

        {state && (
          <p
            className={cn(
              "mt-3 rounded-lg border px-3 py-2 text-[11px]",
              state.ok
                ? "border-up/25 bg-up/[0.06] text-up"
                : "border-down/25 bg-down/[0.06] text-down",
            )}
          >
            {state.ok ? state.message : state.error}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-mint py-2.5 text-xs font-semibold uppercase tracking-wider text-ink transition-all hover:bg-[#5fffcb] hover:shadow-[0_0_28px_-6px_rgba(61,245,192,0.7)] disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save changes"}
          {!pending && <ArrowUpRight className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}
