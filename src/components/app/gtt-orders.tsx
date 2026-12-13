import { CancelGttButton } from "@/components/app/cancel-gtt-button";
import { cn } from "@/lib/utils";

export type GttRow = {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  triggerPrice: number;
  direction: "above" | "below";
  orderType: "market" | "limit";
  limitPrice: number | null;
  status: "active" | "triggered" | "cancelled" | "expired" | "rejected";
  currency: "INR" | "USD";
  error: string | null;
};

const STATUS_STYLES: Record<GttRow["status"], string> = {
  active: "border-amber/25 bg-amber/[0.06] text-amber",
  triggered: "border-mint/25 bg-mint/[0.06] text-mint",
  cancelled: "border-line bg-white/[0.03] text-white/30",
  expired: "border-line bg-white/[0.03] text-white/30",
  rejected: "border-down/25 bg-down/[0.06] text-down",
};

export function GttOrders({ rows }: { rows: GttRow[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60">
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="text-sm font-medium text-white">GTT orders</h2>
          <p className="mt-0.5 text-[11px] text-white/35">
            Good till triggered · waits for your price
          </p>
        </div>
        <span className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-white/40">
          {rows.length}
        </span>
      </div>

      <div className="divide-y divide-line/60 border-t border-line">
        {rows.length === 0 && (
          <div className="px-5 py-8 text-center text-xs text-white/30">
            No GTT orders. Arm one from the order ticket (GTT tab).
          </div>
        )}
        {rows.map((row) => (
          <div
            key={row.id}
            className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]"
          >
            <span
              className={cn(
                "w-12 rounded-md px-1.5 py-0.5 text-center text-[10px] font-semibold uppercase tracking-wider",
                row.side === "buy"
                  ? "bg-up/10 text-up"
                  : "bg-down/10 text-down",
              )}
            >
              {row.side}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[12px] text-white/85">
                {row.symbol}
              </p>
              <p className="text-[10px] text-white/30">
                {row.qty} ·{" "}
                <span className="text-white/45">
                  {row.direction === "above" ? "▲ above" : "▼ below"}{" "}
                  {row.triggerPrice.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </span>{" "}
                · {row.orderType}
                {row.limitPrice
                  ? ` @ ${row.limitPrice.toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })}`
                  : ""}
              </p>
              {row.error && (
                <p className="text-[10px] text-down/80">{row.error}</p>
              )}
            </div>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                STATUS_STYLES[row.status],
              )}
            >
              {row.status}
            </span>
            {row.status === "active" ? (
              <CancelGttButton gttId={row.id} />
            ) : (
              <span className="size-6" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
