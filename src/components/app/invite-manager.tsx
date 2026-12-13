"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Plus, Ticket, Trash2 } from "lucide-react";
import {
  createInviteAction,
  revokeInviteAction,
} from "@/app/actions/invites";
import { cn, timeAgo } from "@/lib/utils";

export type InviteItem = {
  id: string;
  code: string;
  usedByEmail: string | null;
  usedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

function statusOf(item: InviteItem) {
  if (item.usedByEmail) return "used" as const;
  if (item.expiresAt && new Date(item.expiresAt).getTime() < Date.now())
    return "expired" as const;
  return "available" as const;
}

const STATUS_STYLES = {
  available: "border-mint/25 bg-mint/[0.06] text-mint",
  used: "border-line bg-white/[0.03] text-white/35",
  expired: "border-down/25 bg-down/[0.06] text-down",
};

export function InviteManager({ items }: { items: InviteItem[] }) {
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function create() {
    startTransition(async () => {
      const result = await createInviteAction();
      if (result.ok && result.code) {
        setCreated(result.code);
        setError(null);
        router.refresh();
      } else {
        setError(result.error ?? "Failed to create invite.");
      }
    });
  }

  async function copy(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(code);
  }

  function revoke(id: string) {
    startTransition(async () => {
      const result = await revokeInviteAction(id);
      if (!result.ok) setError(result.error ?? "Failed to revoke invite.");
      router.refresh();
    });
  }

  const available = items.filter((i) => statusOf(i) === "available").length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">Invite codes</h2>
            <p className="mt-0.5 text-[11px] text-white/35">
              {available} available · single-use · share one per friend
            </p>
          </div>
          <button
            type="button"
            onClick={create}
            disabled={pending}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-mint px-4 text-xs font-semibold text-ink transition-all hover:bg-[#5fffcb] hover:shadow-[0_0_24px_-6px_rgba(61,245,192,0.6)] disabled:opacity-40"
          >
            <Plus className="size-3.5" />
            Generate invite
          </button>
        </div>

        {created && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-mint/25 bg-mint/[0.05] p-2.5">
            <Ticket className="ml-1 size-4 text-mint" />
            <code className="flex-1 font-mono text-[13px] tracking-wider text-mint">
              {created}
            </code>
            <button
              type="button"
              onClick={() => copy(created)}
              className="flex h-7 items-center gap-1 rounded-md border border-mint/30 px-2.5 text-[10px] text-mint transition-colors hover:bg-mint/10"
            >
              {copied === created ? (
                <>
                  <Check className="size-3" /> Copied
                </>
              ) : (
                <>
                  <Copy className="size-3" /> Copy
                </>
              )}
            </button>
          </div>
        )}

        {error && <p className="mt-3 text-[11px] text-down">{error}</p>}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-white/30">
                <th className="px-5 py-2.5 font-medium">Code</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Used by</th>
                <th className="px-3 py-2.5 font-medium">Created</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-white/30">
                    No invite codes yet. Generate the first one above.
                  </td>
                </tr>
              )}
              {items.map((item) => {
                const status = statusOf(item);
                return (
                  <tr
                    key={item.id}
                    className="border-b border-line/60 text-[13px] transition-colors last:border-0 hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-3 font-mono text-[12px] tracking-wider text-white/85">
                      {item.code}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                          STATUS_STYLES[status],
                        )}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[11px] text-white/40">
                      {item.usedByEmail ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-[11px] text-white/30">
                      {timeAgo(item.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {status === "available" && (
                          <>
                            <button
                              type="button"
                              onClick={() => copy(item.code)}
                              aria-label={`Copy ${item.code}`}
                              className="flex size-6 items-center justify-center rounded-md text-white/25 transition-colors hover:bg-white/[0.05] hover:text-white"
                            >
                              {copied === item.code ? (
                                <Check className="size-3.5 text-mint" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => revoke(item.id)}
                              aria-label={`Revoke ${item.code}`}
                              className="flex size-6 items-center justify-center rounded-md text-white/25 transition-colors hover:bg-down/10 hover:text-down disabled:opacity-40"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
