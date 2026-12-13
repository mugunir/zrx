"use client";

import { useEffect, useState } from "react";

export type LiveQuote = { price: number; changePct: number | null };
export type StreamStatus = "connecting" | "live" | "reconnecting";

/**
 * Subscribes to the SSE quote stream and returns the latest price per symbol.
 * EventSource reconnects automatically when the 45s server window closes.
 */
export function useLiveQuotes() {
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const [status, setStatus] = useState<StreamStatus>("connecting");

  useEffect(() => {
    const source = new EventSource("/api/stream/quotes");

    const onQuotes = (event: MessageEvent) => {
      const rows = JSON.parse(event.data) as Array<{
        symbol: string;
        price: number;
        changePct: number | null;
      }>;
      setQuotes((prev) => {
        const next = { ...prev };
        for (const row of rows) {
          next[row.symbol] = { price: row.price, changePct: row.changePct };
        }
        return next;
      });
      setStatus("live");
    };

    source.addEventListener("quotes", onQuotes as EventListener);
    source.addEventListener("hello", () => setStatus("live"));
    source.onopen = () => setStatus("live");
    source.onerror = () => setStatus("reconnecting");

    return () => {
      source.removeEventListener("quotes", onQuotes as EventListener);
      source.close();
    };
  }, []);

  return { quotes, status };
}
