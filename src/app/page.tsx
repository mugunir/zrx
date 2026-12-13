import { SiteNavbar } from "@/components/site/navbar";
import { SiteFooter } from "@/components/site/footer";
import { Hero } from "@/components/landing/hero";
import { TickerTape } from "@/components/landing/ticker-tape";
import { Features } from "@/components/landing/features";
import { AgentSection } from "@/components/landing/agent-section";
import { LeaderboardPreview } from "@/components/landing/leaderboard-preview";
import { CallToAction } from "@/components/landing/cta";

export default function Home() {
  return (
    <>
      <SiteNavbar />
      <main className="flex-1">
        <Hero />
        <TickerTape />
        <Features />
        <AgentSection />
        <LeaderboardPreview />
        <CallToAction />
      </main>
      <SiteFooter />
    </>
  );
}
