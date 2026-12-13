import { runPoller } from "@/lib/market-data/poller";

export const maxDuration = 60;

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      { ok: false, error: "CRON_SECRET is not configured" },
      { status: 500 },
    );
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runPoller({ limit: 120 });
    return Response.json({ ok: true, ...summary });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "poll failed",
      },
      { status: 500 },
    );
  }
}

export const GET = handle;
export const POST = handle;
