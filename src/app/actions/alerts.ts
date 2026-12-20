"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireViewer } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { instruments, priceAlerts, quotes } from "@/lib/db/schema";

export type AlertActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

const createSchema = z.object({
  instrumentId: z.string().uuid(),
  price: z.number().positive(),
});

export async function createAlertAction(
  input: unknown,
): Promise<AlertActionState> {
  const viewer = await requireViewer();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Enter a positive alert price." };
  }

  const db = getDb();
  const [instrument] = await db
    .select()
    .from(instruments)
    .where(eq(instruments.id, parsed.data.instrumentId))
    .limit(1);
  if (!instrument) return { ok: false, error: "Instrument not found." };

  const [quote] = await db
    .select()
    .from(quotes)
    .where(eq(quotes.instrumentId, instrument.id))
    .limit(1);
  const current = quote ? Number(quote.price) : null;
  const direction =
    current != null && parsed.data.price < current ? "below" : "above";

  await db.insert(priceAlerts).values({
    playerId: viewer.player.id,
    instrumentId: instrument.id,
    direction,
    price: String(parsed.data.price),
  });

  revalidatePath(`/markets/${instrument.symbol}`);
  return {
    ok: true,
    message: `Alert armed ${direction} ${parsed.data.price}`,
  };
}

export async function cancelAlertAction(
  alertId: string,
): Promise<AlertActionState> {
  const viewer = await requireViewer();
  const cancelled = await getDb()
    .update(priceAlerts)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(priceAlerts.id, alertId),
        eq(priceAlerts.playerId, viewer.player.id),
        eq(priceAlerts.status, "active"),
      ),
    )
    .returning({ id: priceAlerts.id });

  if (cancelled.length === 0) {
    return { ok: false, error: "Alert not found or not active." };
  }
  revalidatePath("/markets");
  return { ok: true, message: "Alert cancelled." };
}
