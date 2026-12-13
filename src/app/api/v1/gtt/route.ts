import { z } from "zod";
import { authenticatePlayer } from "@/lib/auth/api-key";
import { getPlayerGtts, placeGttOrder, TradeError } from "@/lib/trading/engine";

const gttSchema = z.object({
  symbol: z.string().min(1).max(32),
  side: z.enum(["buy", "sell"]),
  qty: z.number().positive().max(1_000_000),
  orderType: z.enum(["market", "limit"]),
  limitPrice: z.number().positive().optional(),
  triggerPrice: z.number().positive(),
  expiresAt: z.string().datetime().optional(),
});

export async function POST(request: Request) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = gttSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid GTT order", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await placeGttOrder({
      playerId: player.id,
      ...parsed.data,
      expiresAt: parsed.data.expiresAt
        ? new Date(parsed.data.expiresAt)
        : undefined,
    });
    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof TradeError) {
      return Response.json({ error: error.message }, { status: 422 });
    }
    console.error("place gtt failed", error);
    return Response.json({ error: "gtt failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await getPlayerGtts(player.id);
  return Response.json({
    player: player.name,
    gtts: rows.map(({ gtt, instrument }) => ({
      id: gtt.id,
      symbol: instrument.symbol,
      side: gtt.side,
      orderType: gtt.orderType,
      qty: Number(gtt.qty),
      limitPrice: gtt.limitPrice ? Number(gtt.limitPrice) : null,
      triggerPrice: Number(gtt.triggerPrice),
      triggerDirection: gtt.triggerDirection,
      status: gtt.status,
      expiresAt: gtt.expiresAt,
      orderId: gtt.orderId,
      lastError: gtt.lastError,
      createdAt: gtt.createdAt,
    })),
  });
}
