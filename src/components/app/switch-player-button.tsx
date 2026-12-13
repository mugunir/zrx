"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { switchPlayerAction } from "@/app/actions/players";

export function SwitchPlayerButton({ playerId }: { playerId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await switchPlayerAction(playerId);
          router.refresh();
        })
      }
      className="rounded-full border border-line px-2.5 py-0.5 text-[9px] uppercase tracking-wider text-white/40 transition-colors hover:border-mint/40 hover:text-mint disabled:opacity-40"
    >
      {pending ? "…" : "Switch"}
    </button>
  );
}
