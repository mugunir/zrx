import { WatchlistManager } from "@/components/app/watchlist-manager";
import { requireViewer } from "@/lib/auth/viewer";
import { getWatchlists } from "@/lib/data/watchlists";

export const metadata = { title: "Watchlist" };

export default async function WatchlistPage() {
  const viewer = await requireViewer();
  const lists = await getWatchlists(viewer.player.id);

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/70">
          Trading
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Watchlist
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Multiple lists, drag to reorder. Watched symbols keep polling.
        </p>
      </div>
      <WatchlistManager lists={lists} />
    </div>
  );
}
