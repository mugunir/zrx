export type MarketCode = "NSE" | "BSE" | "NYSE" | "NASDAQ";

export type Market = {
  code: MarketCode;
  name: string;
  short: string;
  country: string;
  city: string;
  timezone: string;
  open: string; // local HH:MM
  close: string;
  currency: "INR" | "USD";
};

export const MARKETS: Record<MarketCode, Market> = {
  NSE: {
    code: "NSE",
    name: "National Stock Exchange",
    short: "NSE",
    country: "India",
    city: "Mumbai",
    timezone: "Asia/Kolkata",
    open: "09:15",
    close: "15:30",
    currency: "INR",
  },
  BSE: {
    code: "BSE",
    name: "Bombay Stock Exchange",
    short: "BSE",
    country: "India",
    city: "Mumbai",
    timezone: "Asia/Kolkata",
    open: "09:15",
    close: "15:30",
    currency: "INR",
  },
  NYSE: {
    code: "NYSE",
    name: "New York Stock Exchange",
    short: "NYSE",
    country: "United States",
    city: "New York",
    timezone: "America/New_York",
    open: "09:30",
    close: "16:00",
    currency: "USD",
  },
  NASDAQ: {
    code: "NASDAQ",
    name: "Nasdaq Stock Market",
    short: "NASDAQ",
    country: "United States",
    city: "New York",
    timezone: "America/New_York",
    open: "09:30",
    close: "16:00",
    currency: "USD",
  },
};

export const MARKET_LIST = Object.values(MARKETS);

const MINUTES = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/**
 * Whether a market is currently in its regular session.
 * Weekends are handled; exchange holidays are not (yet).
 */
export function isMarketOpen(code: MarketCode, at: Date = new Date()) {
  const market = MARKETS[code];
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: market.timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const weekday = get("weekday");
  if (weekday === "Sat" || weekday === "Sun") return false;

  const now = Number(get("hour")) * 60 + Number(get("minute"));
  return now >= MINUTES(market.open) && now < MINUTES(market.close);
}

/** Local exchange time, e.g. "14:32 IST". */
export function marketTime(code: MarketCode, at: Date = new Date()) {
  const market = MARKETS[code];
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: market.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
  return `${time} ${market.timezone === "Asia/Kolkata" ? "IST" : "ET"}`;
}

const marketDay = (code: MarketCode, date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: MARKETS[code].timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

/**
 * Whether a quote can be filled right now: the exchange session must be open
 * and the quote must be a print from today (exchange timezone). The second
 * check also blocks exchange holidays, where Yahoo keeps serving the last
 * close from a previous session.
 */
export function isTradingNow(
  code: MarketCode,
  quoteAsOf: Date,
  at: Date = new Date(),
) {
  return (
    isMarketOpen(code, at) && marketDay(code, quoteAsOf) === marketDay(code, at)
  );
}
