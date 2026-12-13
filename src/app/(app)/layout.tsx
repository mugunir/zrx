import { AppSidebar } from "@/components/app/sidebar";
import { AppTopbar } from "@/components/app/topbar";
import { MobileNav } from "@/components/app/mobile-nav";
import { requireViewer } from "@/lib/auth/viewer";
import { getCachedPortfolio } from "@/lib/data/portfolio";

// Every route in this segment requires auth, so it can't be prerendered.
export const instant = false;

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await requireViewer();
  const portfolio = await getCachedPortfolio(viewer.player.id);

  const cash = {
    INR: portfolio.accounts.find((a) => a.currency === "INR")?.cash ?? 0,
    USD: portfolio.accounts.find((a) => a.currency === "USD")?.cash ?? 0,
  };

  return (
    <div className="min-h-dvh">
      <AppSidebar
        playerName={viewer.player.name}
        activePlayerId={viewer.player.id}
        players={viewer.players.map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type,
        }))}
        agents={viewer.agents.length}
        isAdmin={viewer.user.isAdmin}
        cash={cash}
      />
      <div className="lg:pl-[260px]">
        <AppTopbar playerName={viewer.player.name} />
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-16">
          {children}
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
