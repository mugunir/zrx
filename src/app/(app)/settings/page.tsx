import Link from "next/link";
import { ArrowUpRight, Bot, KeyRound, ShieldCheck, Ticket } from "lucide-react";
import { ChangePasswordForm } from "@/components/app/change-password-form";
import { ProfileForm } from "@/components/app/profile-form";
import { SwitchPlayerButton } from "@/components/app/switch-player-button";
import { requireViewer } from "@/lib/auth/viewer";
import { ACTIVE_PLAYER_COOKIE } from "@/lib/auth/constants";
import { cookies } from "next/headers";
import { cn } from "@/lib/utils";

export const metadata = { title: "Settings" };

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/60 py-3 text-sm last:border-0">
      <span className="text-white/35">{label}</span>
      <span className="min-w-0 truncate text-right text-white/80">
        {children}
      </span>
    </div>
  );
}

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const store = await cookies();
  const activeId =
    store.get(ACTIVE_PLAYER_COOKIE)?.value ?? viewer.player.id;

  return (
    <div className="max-w-3xl space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/70">
          Account
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Profile, security and the players you control.
        </p>
      </div>

      <section className="rounded-2xl border border-line bg-surface/60 p-5">
        <h2 className="text-sm font-medium text-white">Profile</h2>
        <div className="mt-2">
          <Row label="Name">{viewer.user.name}</Row>
          <Row label="Email">{viewer.user.email}</Row>
          <Row label="Role">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider",
                viewer.user.isAdmin
                  ? "border-amber/25 bg-amber/[0.06] text-amber"
                  : "border-line text-white/40",
              )}
            >
              {viewer.user.isAdmin ? "Admin" : "Member"}
            </span>
          </Row>
          <Row label="Member since">
            {viewer.user.createdAt.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Row>
        </div>
        <ProfileForm name={viewer.user.name} />
      </section>

      <section className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-mint" />
          <h2 className="text-sm font-medium text-white">Security</h2>
        </div>
        <p className="mt-1 text-[11px] text-white/35">
          Passwords are scrypt-hashed; sessions are signed httpOnly cookies.
        </p>
        <ChangePasswordForm />
      </section>

      <section className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="size-4 text-violet" />
            <h2 className="text-sm font-medium text-white">Players</h2>
          </div>
          <Link
            href="/agents"
            className="flex items-center gap-1 text-[11px] text-mint transition-colors hover:text-white"
          >
            Manage agents <ArrowUpRight className="size-3" />
          </Link>
        </div>
        <div className="mt-3 space-y-1">
          {viewer.players.map((player) => (
            <div
              key={player.id}
              className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-mint/70 to-violet/70 text-[10px] font-semibold text-ink">
                {player.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="flex-1 text-sm text-white/80">
                {player.name}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-white/25">
                {player.type}
              </span>
              {player.id === activeId && (
                <span className="rounded-full border border-mint/25 bg-mint/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wider text-mint">
                  active
                </span>
              )}
              {player.id !== activeId && (
                <SwitchPlayerButton playerId={player.id} />
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-white/25">
          Switch the active player from the dropdown in the sidebar.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-amber" />
          <h2 className="text-sm font-medium text-white">Developer access</h2>
        </div>
        <div className="mt-2 font-mono text-[11px] leading-6 text-white/45">
          <p>REST · /api/v1/orders · /api/v1/portfolio</p>
          <p>MCP · /api/mcp</p>
          <p>Auth · Authorization: Bearer &lt;player API key&gt;</p>
        </div>
        <p className="mt-2 text-[10px] text-white/25">
          API keys are issued per player on the Agents page.
        </p>
        {viewer.user.isAdmin && (
          <Link
            href="/admin/invites"
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[11px] text-white/55 transition-colors hover:border-amber/40 hover:text-amber"
          >
            <Ticket className="size-3" />
            Manage invite codes
          </Link>
        )}
      </section>
    </div>
  );
}
