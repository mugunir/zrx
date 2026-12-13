import { eq } from "drizzle-orm";
import { z } from "zod";
import { authenticatePlayer } from "@/lib/auth/api-key";
import { getDb } from "@/lib/db";
import { instruments, quotes } from "@/lib/db/schema";
import { getLeaderboard } from "@/lib/data/leaderboard";
import {
  cancelOrder,
  getPlayerOrders,
  getPortfolio,
  placeOrder,
  TradeError,
} from "@/lib/trading/engine";

export const maxDuration = 60;

const PROTOCOL_VERSION = "2025-06-18";

type JsonRpcId = string | number | null;

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "get_portfolio",
    description:
      "Cash balances per currency and open positions with live prices and P&L.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_quote",
    description:
      "Latest price for an instrument symbol, e.g. RELIANCE.NS or NVDA.",
    inputSchema: {
      type: "object",
      properties: {
        symbol: { type: "string", description: "Yahoo-style symbol" },
      },
      required: ["symbol"],
      additionalProperties: false,
    },
  },
  {
    name: "place_order",
    description:
      "Place a paper order. Market orders fill at the latest quote; limit orders rest until crossed.",
    inputSchema: {
      type: "object",
      properties: {
        symbol: { type: "string" },
        side: { type: "string", enum: ["buy", "sell"] },
        qty: { type: "number", exclusiveMinimum: 0 },
        type: { type: "string", enum: ["market", "limit"] },
        limitPrice: {
          type: "number",
          exclusiveMinimum: 0,
          description: "Required for limit orders",
        },
      },
      required: ["symbol", "side", "qty", "type"],
      additionalProperties: false,
    },
  },
  {
    name: "cancel_order",
    description: "Cancel one of your open orders by id.",
    inputSchema: {
      type: "object",
      properties: { orderId: { type: "string" } },
      required: ["orderId"],
      additionalProperties: false,
    },
  },
  {
    name: "get_orders",
    description: "Your recent orders with status and fills.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_leaderboard",
    description: "Season standings across all human and agent players.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

const placeOrderArgs = z.object({
  symbol: z.string().min(1).max(32),
  side: z.enum(["buy", "sell"]),
  qty: z.number().positive().max(1_000_000),
  type: z.enum(["market", "limit"]),
  limitPrice: z.number().positive().optional(),
});

async function callTool(
  playerId: string,
  name: string,
  args: Record<string, unknown>,
) {
  switch (name) {
    case "get_portfolio":
      return getPortfolio(playerId);

    case "get_quote": {
      const symbol = String(args.symbol ?? "").toUpperCase();
      if (!symbol) throw new TradeError("symbol is required");
      const [row] = await getDb()
        .select({ instrument: instruments, quote: quotes })
        .from(instruments)
        .innerJoin(quotes, eq(quotes.instrumentId, instruments.id))
        .where(eq(instruments.symbol, symbol))
        .limit(1);
      if (!row) throw new TradeError(`No quote for ${symbol}`);
      return {
        symbol: row.instrument.symbol,
        name: row.instrument.name,
        market: row.instrument.marketCode,
        currency: row.instrument.currency,
        price: Number(row.quote.price),
        prevClose: row.quote.prevClose ? Number(row.quote.prevClose) : null,
        changePct: row.quote.changePct ? Number(row.quote.changePct) : null,
        asOf: row.quote.asOf,
      };
    }

    case "place_order": {
      const parsed = placeOrderArgs.safeParse(args);
      if (!parsed.success) {
        throw new TradeError(
          parsed.error.issues.map((i) => i.message).join("; "),
        );
      }
      return placeOrder({ playerId, ...parsed.data });
    }

    case "cancel_order":
      return cancelOrder(playerId, String(args.orderId ?? ""));

    case "get_orders": {
      const rows = await getPlayerOrders(playerId, 20);
      return rows.map(({ order, instrument }) => ({
        id: order.id,
        symbol: instrument.symbol,
        side: order.side,
        type: order.type,
        qty: Number(order.qty),
        limitPrice: order.limitPrice ? Number(order.limitPrice) : null,
        status: order.status,
        filledQty: Number(order.filledQty),
        avgFillPrice: order.avgFillPrice
          ? Number(order.avgFillPrice)
          : null,
        createdAt: order.createdAt,
      }));
    }

    case "get_leaderboard":
      return (await getLeaderboard()).slice(0, 10);

    default:
      throw new TradeError(`Unknown tool: ${name}`);
  }
}

/**
 * MCP over Streamable HTTP (JSON responses), authenticated with the same
 * per-player Bearer API key as the REST API.
 */
export async function POST(request: Request) {
  const player = await authenticatePlayer(request);
  if (!player) {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32001, message: "Unauthorized" },
      },
      { status: 401 },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as JsonRpcRequest | null;

  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid Request" },
      },
      { status: 400 },
    );
  }

  const id = body.id ?? null;
  const respond = (result: unknown) =>
    Response.json({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) =>
    Response.json({ jsonrpc: "2.0", id, error: { code, message } });

  switch (body.method) {
    case "initialize":
      return respond({
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "zrx-exchange", version: "1.0.0" },
      });

    case "notifications/initialized":
    case "notifications/cancelled":
      return new Response(null, { status: 202 });

    case "ping":
      return respond({});

    case "tools/list":
      return respond({ tools: TOOLS });

    case "tools/call": {
      const name = String(body.params?.name ?? "");
      const args = (body.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        const result = await callTool(player.id, name, args);
        return respond({
          content: [{ type: "text", text: JSON.stringify(result) }],
        });
      } catch (error) {
        const message =
          error instanceof TradeError
            ? error.message
            : "Tool execution failed";
        return respond({
          content: [{ type: "text", text: message }],
          isError: true,
        });
      }
    }

    default:
      return fail(-32601, `Method not found: ${body.method}`);
  }
}

export function GET() {
  return Response.json(
    { error: "Use POST for MCP (Streamable HTTP, JSON responses)." },
    { status: 405 },
  );
}
