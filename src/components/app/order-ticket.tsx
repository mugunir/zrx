"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Minus, Plus, X } from "lucide-react";
import {
  placeGttAction,
  placeOrderAction,
  type TradeActionState,
} from "@/app/actions/trade";
import { MarketBadge } from "@/components/ui/badge";
import type { MarketCode } from "@/lib/markets";
import { cn, money } from "@/lib/utils";

export type TicketInstrument = {
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  price: number | null;
};

/** The actual order form. Reused by the modal ticket and the dashboard. */
export function OrderForm({ instrument }: { instrument: TicketInstrument }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"market" | "limit" | "gtt" | "sl">("market");
  const [qty, setQty] = useState(1);
  const [limit, setLimit] = useState(instrument.price ?? 0);
  const [trigger, setTrigger] = useState(instrument.price ?? 0);
  const [gttLimit, setGttLimit] = useState("");
  const [state, setState] = useState<TradeActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const gttLimitNum = Number(gttLimit);
  const hasGttLimit =
    gttLimit.trim() !== "" && Number.isFinite(gttLimitNum) && gttLimitNum > 0;
  const referencePrice =
    type === "limit"
      ? limit
      : type === "gtt" || type === "sl"
        ? hasGttLimit
          ? gttLimitNum
          : trigger
        : (instrument.price ?? 0);
  const estimate = referencePrice * qty;

  function submit() {
    startTransition(async () => {
      const result =
        type === "gtt"
          ? await placeGttAction({
              symbol: instrument.symbol,
              side,
              qty,
              triggerPrice: trigger,
              orderType: hasGttLimit ? "limit" : "market",
              limitPrice: hasGttLimit ? gttLimitNum : undefined,
            })
          : type === "sl"
            ? await placeOrderAction({
                symbol: instrument.symbol,
                side,
                qty,
                type: hasGttLimit ? "sl" : "sl_m",
                limitPrice: hasGttLimit ? gttLimitNum : undefined,
                triggerPrice: trigger,
              })
            : await placeOrderAction({
                symbol: instrument.symbol,
                side,
                qty,
                type,
                limitPrice: type === "limit" ? limit : undefined,
              });
      setState(result);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* side */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-black/20 p-1">
        {(["buy", "sell"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            className={cn(
              "rounded-md py-1.5 text-xs font-semibold uppercase tracking-wider transition-all",
              side === s
                ? s === "buy"
                  ? "bg-up/15 text-up shadow-[inset_0_0_0_1px_rgba(43,229,143,0.25)]"
                  : "bg-down/15 text-down shadow-[inset_0_0_0_1px_rgba(255,93,123,0.25)]"
                : "text-white/35 hover:text-white/70",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* type + LTP */}
      <div className="flex items-center gap-2">
        {(["market", "limit", "gtt", "sl"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] uppercase transition-colors",
              type === t
                ? "border-mint/40 bg-mint/[0.07] text-mint"
                : "border-line text-white/35 hover:text-white/60",
            )}
          >
            {t}
          </button>
        ))}
        <span className="ml-auto font-mono text-[11px] text-white/40">
          LTP{" "}
          {instrument.price == null
            ? "on demand"
            : money(instrument.price, instrument.currency)}
        </span>
      </div>

      {/* qty */}
      <div>
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
          Quantity
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="flex size-9 items-center justify-center rounded-lg border border-line text-white/50 transition-colors hover:border-white/25 hover:text-white"
            aria-label="Decrease quantity"
          >
            <Minus className="size-3.5" />
          </button>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) =>
              setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))
            }
            className="h-9 w-full rounded-lg border border-line bg-white/[0.02] text-center font-mono text-sm text-white outline-none focus:border-mint/40"
          />
          <button
            type="button"
            onClick={() => setQty((q) => q + 1)}
            className="flex size-9 items-center justify-center rounded-lg border border-line text-white/50 transition-colors hover:border-white/25 hover:text-white"
            aria-label="Increase quantity"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </div>

      {/* limit price */}
      {type === "limit" && (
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
      )}

      {/* GTT / SL trigger */}
      {(type === "gtt" || type === "sl") && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
              Trigger price
            </p>
            <input
              type="number"
              min={0}
              step="0.01"
              value={trigger}
              onChange={(e) => setTrigger(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-line bg-white/[0.02] px-3 font-mono text-sm text-white outline-none focus:border-mint/40"
            />
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
              Limit{" "}
              <span className="normal-case tracking-normal text-white/20">
                {type === "sl" ? "(SL-M if empty)" : "(optional)"}
              </span>
            </p>
            <input
              type="number"
              min={0}
              step="0.01"
              value={gttLimit}
              placeholder="market"
              onChange={(e) => setGttLimit(e.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-white/[0.02] px-3 font-mono text-sm text-white outline-none placeholder:text-white/20 focus:border-mint/40"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-line pt-3 text-[11px]">
        <span className="text-white/35">Estimated value</span>
        <span className="font-mono text-white/80">
          {instrument.price == null && type === "market"
            ? "at market"
            : money(estimate, instrument.currency)}
        </span>
      </div>

      {state && (
        <p
          className={cn(
            "rounded-lg border px-3 py-2 text-[11px]",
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
        className={cn(
          "flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold uppercase tracking-wider transition-all disabled:opacity-50",
          side === "buy"
            ? "bg-mint text-ink hover:bg-[#5fffcb] hover:shadow-[0_0_28px_-6px_rgba(61,245,192,0.7)]"
            : "bg-down text-ink hover:bg-[#ff7a92] hover:shadow-[0_0_28px_-6px_rgba(255,93,123,0.7)]",
        )}
      >
        {pending
          ? "Placing…"
          : type === "gtt"
            ? `Arm GTT · ${instrument.symbol}`
            : `${side} ${instrument.symbol}`}
        {!pending && <ArrowUpRight className="size-3.5" />}
      </button>

      <p className="text-center text-[10px] text-white/20">
        Paper order · fills only during exchange hours
      </p>
    </div>
  );
}

/** Modal wrapper around the order form (opened from Markets). */
export function OrderTicket({
  instrument,
  onClose,
}: {
  instrument: TicketInstrument;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal
      aria-label={`Order ticket for ${instrument.symbol}`}
    >
      <div className="animate-rise max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl border border-line bg-[#0b1018] shadow-[0_32px_120px_-24px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <MarketBadge market={instrument.market} />
            <div>
              <p className="font-mono text-[13px] text-white">
                {instrument.symbol}
              </p>
              <p className="text-[10px] text-white/30">{instrument.name}</p>
            </div>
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
        <div className="p-4">
          <OrderForm instrument={instrument} />
        </div>
      </div>
    </div>
  );
}
