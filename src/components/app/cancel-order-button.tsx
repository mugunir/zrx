"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { cancelOrderAction } from "@/app/actions/trade";

export function CancelOrderButton({
  orderId,
  symbol,
}: {
  orderId: string;
  symbol: string;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Cancel ${symbol} order`}
      onClick={() =>
        startTransition(async () => {
          await cancelOrderAction(orderId);
          router.refresh();
        })
      }
      className="flex size-6 items-center justify-center rounded-md text-white/25 transition-colors hover:bg-down/10 hover:text-down disabled:opacity-40"
    >
      <X className="size-3.5" />
    </button>
  );
}
