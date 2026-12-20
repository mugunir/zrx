import { getPlayerGtts, getPlayerOrders } from "@/lib/trading/engine";
import type { GttRow } from "@/components/app/gtt-orders";

export type OrderHistoryRow = {
  id: string;
  symbol: string;
  name: string;
  side: "buy" | "sell";
  type: "market" | "limit" | "sl" | "sl_m";
  qty: number;
  filledQty: number;
  limitPrice: number | null;
  triggerPrice: number | null;
  avgFillPrice: number | null;
  status: "open" | "partially_filled" | "filled" | "cancelled" | "rejected";
  currency: "INR" | "USD";
  createdAt: string;
};

export async function getOrderHistory(
  playerId: string,
): Promise<OrderHistoryRow[]> {
  const rows = await getPlayerOrders(playerId, 100);
  return rows.map(({ order, instrument, account }) => ({
    id: order.id,
    symbol: instrument.symbol,
    name: instrument.name,
    side: order.side,
    type: order.type,
    qty: Number(order.qty),
    filledQty: Number(order.filledQty),
    limitPrice: order.limitPrice ? Number(order.limitPrice) : null,
    triggerPrice: order.triggerPrice ? Number(order.triggerPrice) : null,
    avgFillPrice: order.avgFillPrice ? Number(order.avgFillPrice) : null,
    status: order.status,
    currency: account.currency,
    createdAt: order.createdAt.toISOString(),
  }));
}

export async function getGttHistory(playerId: string): Promise<GttRow[]> {
  const rows = await getPlayerGtts(playerId, 50);
  return rows.map(({ gtt, instrument }) => ({
    id: gtt.id,
    symbol: instrument.symbol,
    side: gtt.side,
    qty: Number(gtt.qty),
    triggerPrice: Number(gtt.triggerPrice),
    direction: gtt.triggerDirection,
    orderType: gtt.orderType === "limit" ? "limit" : "market",
    limitPrice: gtt.limitPrice ? Number(gtt.limitPrice) : null,
    status: gtt.status,
    currency: instrument.currency,
    error: gtt.lastError,
  }));
}
