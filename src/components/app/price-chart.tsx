"use client";

import { useEffect, useRef } from "react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  type UTCTimestamp,
} from "lightweight-charts";
import type { CandlePoint } from "@/lib/data/markets";

const UP = "#2be58f";
const DOWN = "#ff5d7b";

export function PriceChart({
  candles,
  currency,
}: {
  candles: CandlePoint[];
  currency: "INR" | "USD";
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || candles.length === 0) return;

    const priceFormatter = new Intl.NumberFormat(
      currency === "INR" ? "en-IN" : "en-US",
      { style: "currency", currency, maximumFractionDigits: 2 },
    );

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "rgba(255,255,255,0.35)",
        fontSize: 10,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.04)" },
        horzLines: { color: "rgba(255,255,255,0.04)" },
      },
      rightPriceScale: { borderColor: "rgba(255,255,255,0.08)" },
      timeScale: {
        borderColor: "rgba(255,255,255,0.08)",
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: {
        vertLine: {
          color: "rgba(61,245,192,0.35)",
          labelBackgroundColor: "#0e131c",
        },
        horzLine: {
          color: "rgba(61,245,192,0.35)",
          labelBackgroundColor: "#0e131c",
        },
      },
      localization: {
        priceFormatter: (price: number) => priceFormatter.format(price),
      },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: UP,
      downColor: DOWN,
      borderVisible: false,
      wickUpColor: UP,
      wickDownColor: DOWN,
    });
    candleSeries.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      })),
    );

    const withVolume = candles.filter(
      (c): c is CandlePoint & { volume: number } => c.volume != null,
    );
    if (withVolume.length > 1) {
      const volumeSeries = chart.addSeries(HistogramSeries, {
        priceScaleId: "volume",
        priceFormat: { type: "volume" },
        lastValueVisible: false,
        priceLineVisible: false,
      });
      volumeSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      volumeSeries.setData(
        withVolume.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.volume,
          color:
            c.close >= c.open
              ? "rgba(43,229,143,0.25)"
              : "rgba(255,93,123,0.25)",
        })),
      );
    }

    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [candles, currency]);

  return <div ref={containerRef} className="h-[340px] w-full" />;
}
