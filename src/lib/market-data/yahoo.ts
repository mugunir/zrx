/**
 * Minimal Yahoo Finance chart client.
 *
 * Yahoo's public endpoints need no key but are unofficial and rate-limited;
 * treat them as best-effort. Everything downstream goes through this module
 * so the provider can be swapped later.
 */

const CHART_BASE = "https://query1.finance.yahoo.com/v8/finance/chart";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  Accept: "application/json,text/plain,*/*",
};

type ChartMeta = {
  symbol?: string;
  currency?: string;
  regularMarketPrice?: number;
  regularMarketTime?: number;
  chartPreviousClose?: number;
  previousClose?: number;
};

type ChartQuote = {
  open?: (number | null)[];
  high?: (number | null)[];
  low?: (number | null)[];
  close?: (number | null)[];
  volume?: (number | null)[];
};

type ChartResponse = {
  chart?: {
    result?: Array<{
      meta: ChartMeta;
      timestamp?: number[];
      indicators?: { quote?: ChartQuote[] };
    }>;
    error?: { code?: string; description?: string } | null;
  };
};

export type YahooCandle = {
  ts: Date;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string | null;
};

export type YahooQuote = {
  symbol: string;
  price: number;
  prevClose: number | null;
  changePct: number | null;
  asOf: Date;
  candles: YahooCandle[];
};

export async function fetchYahooQuote(
  symbol: string,
  interval: "1m" | "5m" | "15m" | "1d" = "5m",
): Promise<YahooQuote> {
  const url = `${CHART_BASE}/${encodeURIComponent(symbol)}?interval=${interval}&range=1d&includePrePost=false`;
  const res = await fetch(url, { headers: HEADERS, cache: "no-store" });

  if (!res.ok) throw new Error(`Yahoo responded ${res.status} for ${symbol}`);

  const body = (await res.json()) as ChartResponse;
  const result = body.chart?.result?.[0];
  if (!result) {
    throw new Error(
      body.chart?.error?.description ?? `No chart data for ${symbol}`,
    );
  }

  const { meta } = result;
  const timestamps = result.timestamp ?? [];
  const raw = result.indicators?.quote?.[0];

  const candles: YahooCandle[] = [];
  if (raw) {
    for (let i = 0; i < timestamps.length; i++) {
      const [open, high, low, close] = [
        raw.open?.[i],
        raw.high?.[i],
        raw.low?.[i],
        raw.close?.[i],
      ];
      if (
        open == null ||
        high == null ||
        low == null ||
        close == null
      ) {
        continue;
      }
      const volume = raw.volume?.[i];
      candles.push({
        ts: new Date(timestamps[i] * 1000),
        open: String(open),
        high: String(high),
        low: String(low),
        close: String(close),
        volume: volume == null ? null : String(volume),
      });
    }
  }

  const lastClose = candles.at(-1)?.close;
  const price = meta.regularMarketPrice ?? (lastClose ? Number(lastClose) : NaN);
  if (!Number.isFinite(price)) {
    throw new Error(`No price available for ${symbol}`);
  }

  const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? null;
  const changePct =
    prevClose && prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : null;

  return {
    symbol: meta.symbol ?? symbol,
    price,
    prevClose,
    changePct,
    asOf: meta.regularMarketTime
      ? new Date(meta.regularMarketTime * 1000)
      : new Date(),
    candles: candles.slice(-120),
  };
}
