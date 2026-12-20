"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, X } from "lucide-react";
import {
  cancelAlertAction,
  createAlertAction,
} from "@/app/actions/alerts";
import { cn, money } from "@/lib/utils";

export type AlertItem = {
  id: string;
  direction: "above" | "below";
  price: number;
  status: "active" | "triggered" | "cancelled";
};

const STATUS_STYLES = {
  active: "border-amber/25 bg-amber/[0.06] text-amber",
  triggered: "border-mint/25 bg-mint/[0.06] text-mint",
  cancelled: "border-line bg-white/[0.03] text-white/30",
} as const;

export function InstrumentAlerts({
  instrumentId,
  currency,
  currentPrice,
  alerts,
}: {
  instrumentId: string;
  currency: "INR" | "USD";
  currentPrice: number | null;
  alerts: AlertItem[];
}) {
  const [price, setPrice] = useState(currentPrice ?? 0);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function create() {
    startTransition(async () => {
      const result = await createAlertAction({ instrumentId, price });
      setMessage(
        result.ok
          ? { ok: true, text: result.message ?? "Alert armed." }
          : { ok: false, text: result.error ?? "Failed." },
      );
      if (result.ok) router.refresh();
    });
  }

  function cancel(id: string) {
    startTransition(async () => {
      const result = await cancelAlertAction(id);
      if (!result.ok) setMessage({ ok: false, text: result.error ?? "Failed." });
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-4">
      <div className="flex items-center gap-2">
        <BellRing className="size-4 text-amber" />
        <h2 className="text-sm font-medium text-white">Price alerts</h2>
      </div>
      <p className="mt-0.5 text-[11px] text-white/35">
        Fires when the poller sees the price cross your level.
      </p>

      <div className="mt-3 flex gap-2">
        <input
          type="number"
          min={0}
          step="0.01"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="h-9 w-full rounded-lg border border-line bg-white/[0.02] px-3 font-mono text-sm text-white outline-none focus:border-mint/40"
        />
        <button
          type="button"
          onClick={create}
          disabled={pending || price <= 0}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-amber px-3 text-xs font-semibold text-ink transition-all hover:bg-[#ffd68a] disabled:opacity-40"
        >
          <Bell className="size-3.5" />
          Alert me
        </button>
      </div>

      {message && (
        <p
          className={cn(
            "mt-2 text-[11px]",
            message.ok ? "text-up" : "text-down",
          )}
        >
          {message.text}
        </p>
      )}

      <div className="mt-3 space-y-1 border-t border-line pt-2">
        {alerts.length === 0 && (
          <p className="py-2 text-center text-[11px] text-white/25">
            No alerts for this instrument.
          </p>
        )}
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-[11px] transition-colors hover:bg-white/[0.03]"
          >
            <span className="font-mono text-white/60">
              {alert.direction === "above" ? "▲" : "▼"}{" "}
              {money(alert.price, currency)}
            </span>
            <span
              className={cn(
                "rounded-full border px-1.5 py-0.5 text-[8px] uppercase tracking-wider",
                STATUS_STYLES[alert.status],
              )}
            >
              {alert.status}
            </span>
            <span className="flex-1" />
            {alert.status === "active" && (
              <button
                type="button"
                onClick={() => cancel(alert.id)}
                disabled={pending}
                aria-label="Cancel alert"
                className="flex size-5 items-center justify-center rounded text-white/25 transition-colors hover:bg-down/10 hover:text-down disabled:opacity-40"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
