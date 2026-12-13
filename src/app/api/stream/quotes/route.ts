import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { instruments, quotes, users } from "@/lib/db/schema";

export const maxDuration = 60;

const TICK_MS = 5000;
/** ~45s per connection, then the client reconnects. Keeps functions short. */
const TICKS = 9;

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return new Response("unauthorized", { status: 401 });
  }

  const [user] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  if (!user) {
    return new Response("unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const onAbort = () => {
        closed = true;
      };
      request.signal.addEventListener("abort", onAbort);

      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
          );
        } catch {
          closed = true;
        }
      };

      const sleep = (ms: number) =>
        new Promise<void>((resolve) => setTimeout(resolve, ms));

      send("hello", { intervalMs: TICK_MS });

      for (let tick = 0; tick < TICKS && !closed; tick++) {
        try {
          const rows = await getDb()
            .select({
              symbol: instruments.symbol,
              price: quotes.price,
              changePct: quotes.changePct,
            })
            .from(quotes)
            .innerJoin(instruments, eq(instruments.id, quotes.instrumentId));

          send(
            "quotes",
            rows.map((row) => ({
              symbol: row.symbol,
              price: Number(row.price),
              changePct:
                row.changePct == null ? null : Number(row.changePct),
            })),
          );
        } catch {
          send("error", { message: "quote refresh failed" });
        }

        if (tick < TICKS - 1) await sleep(TICK_MS);
      }

      request.signal.removeEventListener("abort", onAbort);
      if (!closed) {
        try {
          controller.close();
        } catch {
          // already closed by the consumer
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
