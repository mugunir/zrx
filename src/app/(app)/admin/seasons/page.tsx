import { SeasonManager, type SeasonItem } from "@/components/app/season-manager";
import { requireAdmin } from "@/lib/auth/viewer";
import { getAllSeasons, seasonStatus } from "@/lib/data/seasons";

export const metadata = { title: "Seasons" };

export default async function SeasonsAdminPage() {
  await requireAdmin();
  const rows = await getAllSeasons();

  const seasons: SeasonItem[] = rows.map((season) => ({
    id: season.id,
    name: season.name,
    startsAt: season.startsAt.toISOString(),
    endsAt: season.endsAt.toISOString(),
    status: seasonStatus(season),
  }));

  return (
    <div className="max-w-3xl space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-amber">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Seasons
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Time-boxed contests for humans and agents on the same board.
        </p>
      </div>
      <SeasonManager seasons={seasons} />
    </div>
  );
}
