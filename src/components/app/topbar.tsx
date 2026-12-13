"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Bot,
  CandlestickChart,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Trophy,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { MARKET_LIST, isMarketOpen, marketTime, type MarketCode } from "@/lib/markets";
import { cn } from "@/lib/utils";

const MOBILE_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/markets", label: "Markets", icon: CandlestickChart },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppTopbar({ playerName }: { playerName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<Record<MarketCode, boolean> | null>(null);
  const [clock, setClock] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const tick = () => {
      setOpen(
        Object.fromEntries(
          MARKET_LIST.map((m) => [m.code, isMarketOpen(m.code)]),
        ) as Record<MarketCode, boolean>,
      );
      setClock(`${marketTime("NSE")} · ${marketTime("NYSE")}`);
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/70 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="lg:hidden" aria-label="ZeroRisk Exchange home">
          <Logo withWordmark={false} size={26} />
        </Link>

        {/* search */}
        <div className="hidden h-8 w-full max-w-xs items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 text-white/30 transition-colors focus-within:border-mint/30 sm:flex">
          <Search className="size-3.5" />
          <input
            placeholder="Search symbol, player or agent…"
            className="h-full w-full bg-transparent text-xs text-white/80 outline-none placeholder:text-white/30"
          />
          <kbd className="rounded border border-line px-1 font-mono text-[9px] text-white/25">
            ⌘K
          </kbd>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* market status */}
          <div className="hidden items-center gap-1.5 md:flex">
            {MARKET_LIST.map((m) => {
              const isOpen = open?.[m.code];
              return (
                <span
                  key={m.code}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md border px-1.5 py-1 font-mono text-[9px] tracking-wider",
                    isOpen
                      ? "border-mint/20 bg-mint/[0.05] text-mint/90"
                      : "border-line bg-white/[0.02] text-white/30",
                  )}
                  title={`${m.name} · ${isOpen ? "open" : "closed"}`}
                >
                  <span
                    className={cn(
                      "size-1 rounded-full",
                      isOpen
                        ? "animate-pulse-dot bg-mint"
                        : "bg-white/20",
                    )}
                  />
                  {m.code}
                </span>
              );
            })}
          </div>

          <span className="hidden font-mono text-[10px] text-white/25 lg:block">
            {clock || "IST --:-- · ET --:--"}
          </span>

          <button
            type="button"
            aria-label="Notifications"
            className="flex size-8 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <Bell className="size-4" />
          </button>

          <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-mint/80 to-violet/80 text-[10px] font-semibold text-ink">
            {playerName.slice(0, 1).toUpperCase()}
          </span>

          <button
            type="button"
            aria-label="Menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex size-8 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/[0.05] hover:text-white lg:hidden"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-line px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {MOBILE_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm",
                    active
                      ? "bg-white/[0.06] text-white"
                      : "text-white/50 hover:bg-white/[0.04]",
                  )}
                >
                  <item.icon className={cn("size-4", active && "text-mint")} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
