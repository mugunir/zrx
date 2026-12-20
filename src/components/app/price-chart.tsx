"use client";

import { useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  type UTCTimestamp,
} from "lightweight-charts";
import type { CandlePoint } from "@/lib/data/markets";
import { cn } from "@/lib/utils";

const UP = "#2be58f";
const DOWN = "#ff5d7b";

const TIMEFRAMES = [
  { label: "5m", minutes: 5 },
  { label: "15m", minutes: 15 },
  { label: "1h", minutes: 60 },
  { label: "1D", minutes: 1440 },
] as const;

const INDICATORS = [
  { key: "sma20", label: "SMA 20", color: "#8b7bff" },
  { key: "ema50", label: "EMA 50", color: "#ffc65c" },
] as const;

type IndicatorKey = (typeof INDICATORS)[number]["key"];

function aggregate(candles: CandlePoint[], minutes: number): CandlePoint[] {
  if (minutes <= 5) return candles;
  const bucketSeconds = minutes * 60;
  const out: CandlePoint[] = [];

  for (const candle of candles) {
    const time = Math.floor(candle.time / bucketSeconds) * bucketSeconds;
    const last = out.at(-1);
    if (last && last.time === time) {
      last.high = Math.max(last.high, candle.high);
      last.low = Math.min(last.low, candle.low);
      last.close = candle.close;
      last.volume = (last.volume ?? 0) + (candle.volume ?? 0);
    } else {
      out.push({ ...candle, time });
    }
  }
  return out;
}

function sma(data: CandlePoint[], period: number) {
  const out: Array<{ time: UTCTimestamp; value: number }> = [];
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i].close;
    if (i >= period) sum -= data[i - period].close;
    if (i >= period - 1) {
      out.push({ time: data[i].time as UTCTimestamp, value: sum / period });
    }
  }
  return out;
}

function ema(data: CandlePoint[], period: number) {
  const out: Array<{ time: UTCTimestamp; value: number }> = [];
  if (data.length < period) return out;

  const k = 2 / (period + 1);
  let value =
    data.slice(0, period).reduce((sum, c) => sum + c.close, 0) / period;
  out.push({ time: data[period - 1].time as UTCTimestamp, value });

  for (let i = period; i < data.length; i++) {
    value = data[i].close * k + value * (1 - k);
    out.push({ time: data[i].time as UTCTimestamp, value });
  }
  return out;
}

export function PriceChart({
  candles,
  currency,
}: {
  candles: CandlePoint[];
  currency: "INR" | "USD";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>(TIMEFRAMES[0]);
  const [indicators, setIndicators] = useState<Record<IndicatorKey, boolean>>({
    sma20: true,
    ema50: false,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || candles.length === 0) return;

    const data = aggregate(candles, tf.minutes);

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
      data.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      })),
    );

    for (const indicator of INDICATORS) {
      if (!indicators[indicator.key]) continue;
      const line = chart.addSeries(LineSeries, {
        color: indicator.color,
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      line.setData(
        indicator.key === "sma20" ? sma(data, 20) : ema(data, 50),
      );
    }

    const withVolume = data.filter(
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
  }, [candles, currency, tf, indicators]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="flex gap-0.5 rounded-lg border border-line bg-black/20 p-1">
          {TIMEFRAMES.map((timeframe) => (
            <button
              key={timeframe.label}
              type="button"
              onClick={() => setTf(timeframe)}
              className={cn(
                "rounded-md px-2 py-0.5 font-mono text-[10px] transition-colors",
                tf.label === timeframe.label
                  ? "bg-white/[0.08] text-white"
                  : "text-white/35 hover:text-white/70",
              )}
            >
              {timeframe.label}
            </button>
          ))}
        </div>
        <div className="flex gap-0.5 rounded-lg border border-line bg-black/20 p-1">
          {INDICATORS.map((indicator) => (
            <button
              key={indicator.key}
              type="button"
              onClick={() =>
                setIndicators((prev) => ({
                  ...prev,
                  [indicator.key]: !prev[indicator.key],
                }))
              }
              className={cn(
                "rounded-md px-2 py-0.5 font-mono text-[10px] transition-colors",
                indicators[indicator.key]
                  ? "bg-white/[0.08]"
                  : "text-white/35 hover:text-white/70",
              )}
              style={
                indicators[indicator.key]
                  ? { color: indicator.color }
                  : undefined
              }
            >
              {indicator.label}
            </button>
          ))}
        </div>
      </div>
      <div ref={containerRef} className="h-[340px] w-full" />
    </div>
  );
}
