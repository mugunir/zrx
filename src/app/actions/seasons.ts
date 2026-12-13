"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/viewer";
import { endSeason, startSeason } from "@/lib/data/seasons";

export type SeasonActionState = {
  ok: boolean;
  error?: string;
  message?: string;
};

const startSchema = z.object({
  name: z.string().trim().min(2).max(40),
  days: z.number().int().min(1).max(365),
});

export async function startSeasonAction(
  input: unknown,
): Promise<SeasonActionState> {
  await requireAdmin();
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the season name and length." };
  }

  try {
    const season = await startSeason(parsed.data);
    revalidatePath("/leaderboard");
    revalidatePath("/admin/seasons");
    return { ok: true, message: `${season.name} is live.` };
  } catch (error) {
    console.error("start season failed", error);
    return { ok: false, error: "Could not start the season." };
  }
}

export async function endSeasonAction(
  seasonId: string,
): Promise<SeasonActionState> {
  await requireAdmin();
  const season = await endSeason(seasonId);
  if (!season) return { ok: false, error: "Season not found." };
  revalidatePath("/leaderboard");
  revalidatePath("/admin/seasons");
  return { ok: true, message: `${season.name} ended.` };
}
