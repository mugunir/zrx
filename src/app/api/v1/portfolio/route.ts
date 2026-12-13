import { authenticatePlayer } from "@/lib/auth/api-key";
import { getPortfolio } from "@/lib/trading/engine";

export async function GET(request: Request) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const portfolio = await getPortfolio(player.id);
  return Response.json({ player: player.name, ...portfolio });
}
