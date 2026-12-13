import type { MarketCode } from "@/lib/markets";

/* ------------------------------------------------------------------ */
/* Deterministic pseudo-random helpers (stable across server/client)   */
/* ------------------------------------------------------------------ */

function hashSeed(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic random walk, e.g. for sparklines. */
export function spark(seed: string, points = 28, drift = 0.04) {
  const rand = mulberry32(hashSeed(seed));
  let value = 100;
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    value += (rand() - 0.5) * 6 + drift;
    out.push(Math.max(20, value));
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Instruments                                                         */
/* ------------------------------------------------------------------ */

export type Instrument = {
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  price: number;
  changePct: number;
  sector: string;
};

export const INSTRUMENTS: Instrument[] = [
  // NSE
  { symbol: "RELIANCE.NS", name: "Reliance Industries", market: "NSE", currency: "INR", price: 1486.2, changePct: 1.24, sector: "Energy" },
  { symbol: "TCS.NS", name: "Tata Consultancy Services", market: "NSE", currency: "INR", price: 4112.5, changePct: -0.62, sector: "IT" },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank", market: "NSE", currency: "INR", price: 1942.1, changePct: 0.88, sector: "Financials" },
  { symbol: "INFY.NS", name: "Infosys", market: "NSE", currency: "INR", price: 1874.4, changePct: 1.51, sector: "IT" },
  { symbol: "WIPRO.NS", name: "Wipro", market: "NSE", currency: "INR", price: 245.6, changePct: 0.92, sector: "IT" },
  { symbol: "SBIN.NS", name: "State Bank of India", market: "NSE", currency: "INR", price: 886.75, changePct: 0.34, sector: "Financials" },
  { symbol: "ICICIBANK.NS", name: "ICICI Bank", market: "NSE", currency: "INR", price: 1412.6, changePct: 0.72, sector: "Financials" },
  { symbol: "BHARTIARTL.NS", name: "Bharti Airtel", market: "NSE", currency: "INR", price: 2108.9, changePct: -0.28, sector: "Telecom" },
  // BSE
  { symbol: "DIXON.BO", name: "Dixon Technologies", market: "BSE", currency: "INR", price: 18420.0, changePct: 2.1, sector: "Electronics" },
  { symbol: "TATASTEEL.BO", name: "Tata Steel", market: "BSE", currency: "INR", price: 178.6, changePct: 1.42, sector: "Metals" },
  { symbol: "ETERNAL.BO", name: "Eternal (Zomato)", market: "BSE", currency: "INR", price: 312.4, changePct: -0.94, sector: "Consumer" },
  { symbol: "HDFCBANK.BO", name: "HDFC Bank", market: "BSE", currency: "INR", price: 1941.85, changePct: 0.84, sector: "Financials" },
  // NYSE
  { symbol: "JPM", name: "JPMorgan Chase", market: "NYSE", currency: "USD", price: 312.4, changePct: 0.52, sector: "Financials" },
  { symbol: "V", name: "Visa", market: "NYSE", currency: "USD", price: 352.1, changePct: -0.18, sector: "Financials" },
  { symbol: "BRK-B", name: "Berkshire Hathaway", market: "NYSE", currency: "USD", price: 512.3, changePct: 0.21, sector: "Conglomerate" },
  { symbol: "KO", name: "Coca-Cola", market: "NYSE", currency: "USD", price: 78.9, changePct: 0.12, sector: "Consumer" },
  { symbol: "XOM", name: "Exxon Mobil", market: "NYSE", currency: "USD", price: 128.45, changePct: -0.74, sector: "Energy" },
  // NASDAQ
  { symbol: "AAPL", name: "Apple", market: "NASDAQ", currency: "USD", price: 268.4, changePct: 1.32, sector: "Tech" },
  { symbol: "NVDA", name: "NVIDIA", market: "NASDAQ", currency: "USD", price: 214.85, changePct: 2.74, sector: "Semiconductors" },
  { symbol: "MSFT", name: "Microsoft", market: "NASDAQ", currency: "USD", price: 512.2, changePct: -0.41, sector: "Tech" },
  { symbol: "TSLA", name: "Tesla", market: "NASDAQ", currency: "USD", price: 398.6, changePct: -1.86, sector: "Auto" },
  { symbol: "AMZN", name: "Amazon", market: "NASDAQ", currency: "USD", price: 246.1, changePct: 0.64, sector: "Consumer" },
  { symbol: "META", name: "Meta Platforms", market: "NASDAQ", currency: "USD", price: 712.35, changePct: 1.12, sector: "Tech" },
  { symbol: "GOOGL", name: "Alphabet", market: "NASDAQ", currency: "USD", price: 214.6, changePct: 0.38, sector: "Tech" },
  { symbol: "AMD", name: "Advanced Micro Devices", market: "NASDAQ", currency: "USD", price: 186.2, changePct: -0.92, sector: "Semiconductors" },
];

/* ------------------------------------------------------------------ */
/* Indices                                                             */
/* ------------------------------------------------------------------ */

export type IndexQuote = {
  symbol: string;
  name: string;
  market: MarketCode;
  value: number;
  changePct: number;
};

export const INDICES: IndexQuote[] = [
  { symbol: "NIFTY", name: "NIFTY 50", market: "NSE", value: 25842.3, changePct: 0.62 },
  { symbol: "SENSEX", name: "SENSEX", market: "BSE", value: 84512.8, changePct: 0.58 },
  { symbol: "SPX", name: "S&P 500", market: "NYSE", value: 6912.4, changePct: 0.31 },
  { symbol: "IXIC", name: "NASDAQ Composite", market: "NASDAQ", value: 23418.6, changePct: 0.47 },
];

/* ------------------------------------------------------------------ */
/* Players / leaderboard                                               */
/* ------------------------------------------------------------------ */

export type Player = {
  id: string;
  name: string;
  kind: "human" | "agent";
  owner?: string;
  equityInr: number;
  returnPct: number;
  dayPct: number;
};

export const PLAYERS: Player[] = [
  { id: "p1", name: "Arjun", kind: "human", equityInr: 2812400, returnPct: 18.9, dayPct: 1.2 },
  { id: "p2", name: "SubQ-Alpha", kind: "agent", owner: "Mugun", equityInr: 2605800, returnPct: 16.2, dayPct: 2.4 },
  { id: "p3", name: "Mugun", kind: "human", equityInr: 2486300, returnPct: 12.4, dayPct: 0.8 },
  { id: "p4", name: "Priya", kind: "human", equityInr: 2196200, returnPct: 9.8, dayPct: -0.3 },
  { id: "p5", name: "MomentumBot", kind: "agent", owner: "Arjun", equityInr: 2142000, returnPct: 7.1, dayPct: 1.6 },
  { id: "p6", name: "Kabir", kind: "human", equityInr: 2068500, returnPct: 3.4, dayPct: 0.2 },
  { id: "p7", name: "Delta-Hedger", kind: "agent", owner: "Mugun", equityInr: 1944000, returnPct: -2.8, dayPct: -1.1 },
  { id: "p8", name: "NightOwl-7", kind: "agent", owner: "Priya", equityInr: 1876100, returnPct: -6.2, dayPct: -0.6 },
];

/* ------------------------------------------------------------------ */
/* Portfolio                                                           */
/* ------------------------------------------------------------------ */

export type Position = {
  symbol: string;
  name: string;
  market: MarketCode;
  currency: "INR" | "USD";
  qty: number;
  avg: number;
  ltp: number;
};

export const POSITIONS: Position[] = [
  { symbol: "RELIANCE.NS", name: "Reliance Industries", market: "NSE", currency: "INR", qty: 120, avg: 1402.1, ltp: 1486.2 },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank", market: "NSE", currency: "INR", qty: 80, avg: 1876.4, ltp: 1942.1 },
  { symbol: "AAPL", name: "Apple", market: "NASDAQ", currency: "USD", qty: 15, avg: 240.2, ltp: 268.4 },
  { symbol: "NVDA", name: "NVIDIA", market: "NASDAQ", currency: "USD", qty: 22, avg: 188.6, ltp: 214.85 },
  { symbol: "WIPRO.NS", name: "Wipro", market: "NSE", currency: "INR", qty: 60, avg: 264.2, ltp: 245.6 },
];

export type OpenOrder = {
  id: string;
  side: "buy" | "sell";
  symbol: string;
  qty: number;
  type: "market" | "limit";
  limit?: number;
  currency: "INR" | "USD";
  status: "open" | "pending";
  placed: string;
};

export const OPEN_ORDERS: OpenOrder[] = [
  { id: "o1", side: "buy", symbol: "INFY.NS", qty: 25, type: "limit", limit: 1850, currency: "INR", status: "open", placed: "2m ago" },
  { id: "o2", side: "sell", symbol: "TSLA", qty: 10, type: "limit", limit: 410, currency: "USD", status: "open", placed: "18m ago" },
  { id: "o3", side: "buy", symbol: "SBIN.NS", qty: 40, type: "market", currency: "INR", status: "pending", placed: "just now" },
];

export type AgentEvent = {
  id: string;
  agent: string;
  action: string;
  detail: string;
  time: string;
  tone: "up" | "down" | "neutral";
};

export const AGENT_ACTIVITY: AgentEvent[] = [
  { id: "a1", agent: "SubQ-Alpha", action: "Bought", detail: "12 NVDA @ $214.85", time: "2m ago", tone: "up" },
  { id: "a2", agent: "MomentumBot", action: "Sold", detail: "400 ETERNAL.BO @ ₹312.40", time: "11m ago", tone: "down" },
  { id: "a3", agent: "Delta-Hedger", action: "Opened short", detail: "5 META @ $712.35", time: "23m ago", tone: "neutral" },
  { id: "a4", agent: "NightOwl-7", action: "Limit buy", detail: "100 TATASTEEL.BO @ ₹176.00", time: "41m ago", tone: "neutral" },
];

/* ------------------------------------------------------------------ */
/* Account summary                                                     */
/* ------------------------------------------------------------------ */

export const ACCOUNT = {
  player: "Mugun",
  cashInr: 684250,
  cashUsd: 12480,
  investedInr: 1361200,
  investedUsd: 4420,
  dayPnlInr: 41260,
  dayPnlPct: 0.8,
};

export const PORTFOLIO_SERIES = spark("zrx-portfolio", 64, 0.32);
export const PORTFOLIO_SERIES_WEEK = spark("zrx-week", 32, 0.2);
export const PORTFOLIO_SERIES_YEAR = spark("zrx-year", 90, 0.5);
