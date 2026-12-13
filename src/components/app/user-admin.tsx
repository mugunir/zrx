"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound } from "lucide-react";
import { createResetLinkAction } from "@/app/actions/password-reset";
import { setAdminAction } from "@/app/actions/users";
import { cn } from "@/lib/utils";

export type MemberRow = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  players: number;
  createdAt: string;
};

export function UserAdmin({
  users,
  selfUserId,
}: {
  users: MemberRow[];
  selfUserId: string;
}) {
  const [link, setLink] = useState<{ name: string; path: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggleAdmin(user: MemberRow) {
    startTransition(async () => {
      const result = await setAdminAction(user.id, !user.isAdmin);
      if (result.ok) {
        setError(null);
        router.refresh();
      } else {
        setError(result.error ?? "Could not update the role.");
      }
    });
  }

  function issue(user: MemberRow) {
    startTransition(async () => {
      const result = await createResetLinkAction(user.id);
      if (result.ok && result.path) {
        setLink({ name: user.name, path: result.path });
        setCopied(false);
        setError(null);
      } else {
        setError(result.error ?? "Could not create the reset link.");
      }
    });
  }

  async function copy() {
    if (!link) return;
    await navigator.clipboard.writeText(
      `${window.location.origin}${link.path}`,
    );
    setCopied(true);
  }

  return (
    <div className="space-y-4">
      {link && (
        <div className="rounded-2xl border border-mint/30 bg-mint/[0.05] p-4">
          <p className="flex items-center gap-2 text-xs font-medium text-mint">
            <KeyRound className="size-3.5" />
            One-time reset link for {link.name} · valid 24h
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto whitespace-nowrap rounded-lg border border-mint/20 bg-black/30 px-3 py-2 font-mono text-[11px] text-mint/90">
              {link.path}
            </code>
            <button
              type="button"
              onClick={copy}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-mint/30 px-3 text-[11px] text-mint transition-colors hover:bg-mint/10"
            >
              {copied ? (
                <>
                  <Check className="size-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="size-3.5" /> Copy
                </>
              )}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-mint/60">
            Send it to them over WhatsApp or email. It stops working after
            one use.
          </p>
        </div>
      )}

      {error && <p className="text-[11px] text-down">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-white/30">
                <th className="px-5 py-2.5 font-medium">Member</th>
                <th className="px-3 py-2.5 font-medium">Role</th>
                <th className="px-3 py-2.5 text-right font-medium">Players</th>
                <th className="px-3 py-2.5 font-medium">Joined</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-line/60 text-[13px] transition-colors last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-mint/70 to-violet/70 text-[10px] font-semibold text-ink">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-white/90">{user.name}</p>
                        <p className="text-[10px] text-white/30">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                        user.isAdmin
                          ? "border-amber/25 bg-amber/[0.06] text-amber"
                          : "border-line text-white/35",
                      )}
                    >
                      {user.isAdmin ? "admin" : "member"}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-white/50">
                    {user.players}
                  </td>
                  <td className="px-3 py-3 text-[11px] text-white/30">
                    {new Date(user.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => issue(user)}
                        className="rounded-md border border-line px-2.5 py-1 text-[11px] text-white/55 transition-colors hover:border-mint/40 hover:text-mint disabled:opacity-40"
                      >
                        Reset password
                      </button>
                      {user.id === selfUserId ? (
                        <span className="rounded-md border border-line px-2 py-1 text-[9px] uppercase tracking-wider text-white/20">
                          you
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => toggleAdmin(user)}
                          className="rounded-md border border-line px-2.5 py-1 text-[11px] text-white/55 transition-colors hover:border-amber/40 hover:text-amber disabled:opacity-40"
                        >
                          {user.isAdmin ? "Remove admin" : "Make admin"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
