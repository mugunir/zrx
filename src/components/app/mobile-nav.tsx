"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CandlestickChart,
  LayoutDashboard,
  Settings,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/markets", label: "Markets", icon: CandlestickChart },
  { href: "/leaderboard", label: "Board", icon: Trophy },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center gap-1 py-2.5 text-[9px] font-medium transition-colors",
                active ? "text-mint" : "text-white/35 hover:text-white/70",
              )}
            >
              {active && (
                <span
                  aria-hidden
                  className="absolute -top-px h-px w-8 bg-gradient-to-r from-transparent via-mint to-transparent"
                />
              )}
              <item.icon
                className={cn(
                  "size-[18px]",
                  active && "drop-shadow-[0_0_8px_rgba(61,245,192,0.45)]",
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
