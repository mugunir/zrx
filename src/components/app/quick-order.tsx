"use client";

import { useState } from "react";
import { OrderForm, type TicketInstrument } from "@/components/app/order-ticket";
import { MarketBadge } from "@/components/ui/badge";

export function QuickOrder({
  instruments,
}: {
  instruments: TicketInstrument[];
}) {
  const [symbol, setSymbol] = useState(instruments[0]?.symbol ?? "");
  const selected =
    instruments.find((i) => i.symbol === symbol) ?? instruments[0];

  if (!selected) {
    return (
      <div
        id="quick-order"
        className="rounded-2xl border border-line bg-surface/60 p-5 text-xs text-white/30"
      >
        No priced instruments yet. Run the quote poller, then try again.
      </div>
    );
  }

  return (
    <div
      id="quick-order"
      className="rounded-2xl border border-line bg-surface/60 p-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium text-white">Quick order</h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            Trade without leaving the dashboard
          </p>
        </div>
        <MarketBadge market={selected.market} />
      </div>

      <div className="mt-3">
        <select
          value={selected.symbol}
          onChange={(e) => setSymbol(e.target.value)}
          aria-label="Instrument"
          className="h-9 w-full appearance-none rounded-lg border border-line bg-[#0b1018] px-2.5 font-mono text-xs text-white outline-none focus:border-mint/40"
        >
          {instruments.map((i) => (
            <option key={i.symbol} value={i.symbol}>
              {i.symbol} · {i.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3">
        <OrderForm key={selected.symbol} instrument={selected} />
      </div>
    </div>
  );
}
