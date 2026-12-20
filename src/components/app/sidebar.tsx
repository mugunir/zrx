"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bot,
  CandlestickChart,
  Check,
  ChevronDown,
  Flag,
  LayoutDashboard,
  LogOut,
  Plus,
  ReceiptText,
  Settings,
  Star,
  Ticket,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { logoutAction } from "@/app/actions/auth";
import { switchPlayerAction } from "@/app/actions/players";
import { cn, inr, usd } from "@/lib/utils";

const NAV = [
  {
    group: "Arena",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/markets", label: "Markets", icon: CandlestickChart },
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
      { href: "/watchlist", label: "Watchlist", icon: Star },
      { href: "/agents", label: "Agents", icon: Bot },
    ],
  },
  {
    group: "Trading",
    items: [{ href: "/orders", label: "Orders", icon: ReceiptText }],
  },
  {
    group: "Account",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

const ADMIN_NAV = {
  group: "Admin",
  items: [
    { href: "/admin/invites", label: "Invites", icon: Ticket },
    { href: "/admin/seasons", label: "Seasons", icon: Flag },
    { href: "/admin/users", label: "Members", icon: Users },
  ],
};

const AVATAR_GRADIENTS = [
  "from-mint/80 to-violet/80",
  "from-violet/80 to-sky-400/80",
  "from-amber/80 to-down/80",
  "from-up/80 to-mint/80",
];

type SidebarPlayer = { id: string; name: string; type: "human" | "agent" };

type AppSidebarProps = {
  playerName: string;
  activePlayerId: string;
  players: SidebarPlayer[];
  agents: number;
  isAdmin?: boolean;
  cash: { INR: number; USD: number };
};

export function AppSidebar({
  playerName,
  activePlayerId,
  players,
  agents,
  isAdmin,
  cash,
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const groups = isAdmin ? [...NAV, ADMIN_NAV] : NAV;

  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function switchTo(playerId: string) {
    if (playerId === activePlayerId) {
      setOpen(false);
      return;
    }
    startTransition(async () => {
      await switchPlayerAction(playerId);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-line bg-ink-2/80 px-3 py-4 backdrop-blur-xl lg:flex">
      <div className="px-2">
        <Link href="/" aria-label="ZeroRisk Exchange home">
          <Logo />
        </Link>
      </div>

      {/* player switcher */}
      <div ref={menuRef} className="relative mt-5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface/70 p-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-mint/80 to-violet/80 text-xs font-semibold text-ink">
            {playerName.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-white">
              {playerName}
            </span>
            <span className="block text-[10px] text-white/35">
              {players.find((p) => p.id === activePlayerId)?.type === "agent"
                ? "Agent"
                : "Human"}{" "}
              · {agents} {agents === 1 ? "agent" : "agents"}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 text-white/30 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              role="menu"
              className="absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-line bg-[#0b1018] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)]"
            >
              <p className="px-3 pb-1 pt-2.5 text-[9px] font-medium uppercase tracking-[0.18em] text-white/25">
                Trade as
              </p>
              {players.map((player, i) => (
                <button
                  key={player.id}
                  type="button"
                  role="menuitem"
                  disabled={pending}
                  onClick={() => switchTo(player.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-white/[0.05] disabled:opacity-50",
                    player.id === activePlayerId
                      ? "text-white"
                      : "text-white/55",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full bg-gradient-to-br text-[9px] font-semibold text-ink",
                      AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length],
                    )}
                  >
                    {player.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{player.name}</span>
                  <span className="text-[8px] uppercase tracking-wider text-white/25">
                    {player.type}
                  </span>
                  {player.id === activePlayerId && (
                    <Check className="size-3 text-mint" />
                  )}
                </button>
              ))}
              <div className="mt-1 border-t border-line p-1">
                <Link
                  href="/agents"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] text-white/40 transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <Plus className="size-3" />
                  Manage agents
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav className="mt-6 flex-1 space-y-6 overflow-y-auto pb-4">
        {groups.map((group) => (
          <div key={group.group}>
            <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/25">
              {group.group}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(item.href + "/"));
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors",
                      active
                        ? "text-white"
                        : "text-white/45 hover:bg-white/[0.04] hover:text-white/80",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-lg border border-white/[0.07] bg-white/[0.06]"
                        transition={{
                          type: "spring",
                          bounce: 0.2,
                          duration: 0.5,
                        }}
                      />
                    )}
                    <item.icon
                      className={cn(
                        "relative size-4",
                        active ? "text-mint" : "text-white/35",
                      )}
                    />
                    <span className="relative">{item.label}</span>
                    {item.label === "Leaderboard" && (
                      <span className="relative ml-auto rounded-md border border-violet/25 bg-violet/[0.07] px-1.5 py-0.5 font-mono text-[9px] text-violet">
                        S1
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* wallets */}
      <div className="rounded-xl border border-line bg-surface/60 p-3">
        <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.16em] text-white/30">
          <span>Wallets</span>
          <Wallet className="size-3" />
        </div>
        <div className="mt-2 space-y-1 font-mono text-[13px] text-white/85">
          <div className="flex items-baseline justify-between">
            <span>{inr(cash.INR, { maximumFractionDigits: 0 })}</span>
            <span className="font-sans text-[9px] uppercase text-white/30">
              INR
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span>{usd(cash.USD, { maximumFractionDigits: 0 })}</span>
            <span className="font-sans text-[9px] uppercase text-white/30">
              USD
            </span>
          </div>
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-mint to-violet" />
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Link
          href="/agents"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-dashed border-line py-2 text-xs text-white/40 transition-colors hover:border-mint/40 hover:text-mint"
        >
          <Plus className="size-3.5" />
          New agent
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Sign out"
            className="flex size-[34px] items-center justify-center rounded-lg border border-line text-white/35 transition-colors hover:border-down/40 hover:text-down"
          >
            <LogOut className="size-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}
