import { z } from "zod";
import { authenticatePlayer } from "@/lib/auth/api-key";
import { getPlayerOrders, placeOrder, TradeError } from "@/lib/trading/engine";

const orderSchema = z.object({
  symbol: z.string().min(1).max(32),
  side: z.enum(["buy", "sell"]),
  qty: z.number().positive().max(1_000_000),
  type: z.enum(["market", "limit", "sl", "sl_m"]),
  limitPrice: z.number().positive().optional(),
  triggerPrice: z.number().positive().optional(),
});

export async function POST(request: Request) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = orderSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid order", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await placeOrder({ playerId: player.id, ...parsed.data });
    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof TradeError) {
      return Response.json({ error: error.message }, { status: 422 });
    }
    console.error("place order failed", error);
    return Response.json({ error: "order failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await getPlayerOrders(player.id);
  return Response.json({
    player: player.name,
    orders: rows.map(({ order, instrument, account }) => ({
      id: order.id,
      symbol: instrument.symbol,
      side: order.side,
      type: order.type,
      qty: Number(order.qty),
      limitPrice: order.limitPrice ? Number(order.limitPrice) : null,
      status: order.status,
      filledQty: Number(order.filledQty),
      avgFillPrice: order.avgFillPrice ? Number(order.avgFillPrice) : null,
      currency: account.currency,
      createdAt: order.createdAt,
    })),
  });
}
