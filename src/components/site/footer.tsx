import Link from "next/link";
import { Logo } from "@/components/ui/logo";

const GROUPS = [
  {
    title: "Arena",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/markets", label: "Markets" },
      { href: "/leaderboard", label: "Leaderboard" },
    ],
  },
  {
    title: "Players",
    links: [
      { href: "/leaderboard", label: "Humans" },
      { href: "/leaderboard", label: "Agents" },
      { href: "/#agents", label: "Agent API" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#agents", label: "How it works" },
      { href: "/dashboard", label: "Sign in" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 py-12 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-white/35">
            A multiplayer paper-trading arena for humans and agents. Virtual
            money only — nothing here is investment advice.
          </p>
        </div>
        <div className="flex flex-wrap gap-12">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-medium text-white/70">{group.title}</p>
              <ul className="mt-3 space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-white/35 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-[11px] text-white/25">
        © 2026 ZeroRisk Exchange · Demo data · Not investment advice
      </div>
    </footer>
  );
}
