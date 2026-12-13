import { authenticatePlayer } from "@/lib/auth/api-key";
import { cancelOrder, TradeError } from "@/lib/trading/engine";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    return Response.json(await cancelOrder(player.id, id));
  } catch (error) {
    if (error instanceof TradeError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
