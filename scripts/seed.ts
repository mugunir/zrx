import "./env";

import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../src/lib/db";
import {
  accounts,
  instruments,
  invites,
  markets,
  players,
  users,
  watchlistItems,
  watchlists,
} from "../src/lib/db/schema";
import { hashApiKey } from "../src/lib/auth/api-key";
import { hashPassword } from "../src/lib/auth/password";

const MARKETS = [
  { code: "NSE", name: "National Stock Exchange", country: "India", timezone: "Asia/Kolkata", opensAt: "09:15", closesAt: "15:30", currency: "INR" as const },
  { code: "BSE", name: "Bombay Stock Exchange", country: "India", timezone: "Asia/Kolkata", opensAt: "09:15", closesAt: "15:30", currency: "INR" as const },
  { code: "NYSE", name: "New York Stock Exchange", country: "United States", timezone: "America/New_York", opensAt: "09:30", closesAt: "16:00", currency: "USD" as const },
  { code: "NASDAQ", name: "Nasdaq Stock Market", country: "United States", timezone: "America/New_York", opensAt: "09:30", closesAt: "16:00", currency: "USD" as const },
];

const INSTRUMENTS = [
  { market: "NSE", symbol: "RELIANCE.NS", name: "Reliance Industries", sector: "Energy" },
  { market: "NSE", symbol: "TCS.NS", name: "Tata Consultancy Services", sector: "IT" },
  { market: "NSE", symbol: "HDFCBANK.NS", name: "HDFC Bank", sector: "Financials" },
  { market: "NSE", symbol: "INFY.NS", name: "Infosys", sector: "IT" },
  { market: "NSE", symbol: "WIPRO.NS", name: "Wipro", sector: "IT" },
  { market: "NSE", symbol: "SBIN.NS", name: "State Bank of India", sector: "Financials" },
  { market: "NSE", symbol: "ICICIBANK.NS", name: "ICICI Bank", sector: "Financials" },
  { market: "NSE", symbol: "BHARTIARTL.NS", name: "Bharti Airtel", sector: "Telecom" },
  { market: "BSE", symbol: "DIXON.BO", name: "Dixon Technologies", sector: "Electronics" },
  { market: "BSE", symbol: "TATASTEEL.BO", name: "Tata Steel", sector: "Metals" },
  { market: "BSE", symbol: "ETERNAL.BO", name: "Eternal (Zomato)", sector: "Consumer" },
  { market: "BSE", symbol: "HDFCBANK.BO", name: "HDFC Bank", sector: "Financials" },
  { market: "NYSE", symbol: "JPM", name: "JPMorgan Chase", sector: "Financials" },
  { market: "NYSE", symbol: "V", name: "Visa", sector: "Financials" },
  { market: "NYSE", symbol: "BRK-B", name: "Berkshire Hathaway", sector: "Conglomerate" },
  { market: "NYSE", symbol: "KO", name: "Coca-Cola", sector: "Consumer" },
  { market: "NYSE", symbol: "XOM", name: "Exxon Mobil", sector: "Energy" },
  { market: "NASDAQ", symbol: "AAPL", name: "Apple", sector: "Tech" },
  { market: "NASDAQ", symbol: "NVDA", name: "NVIDIA", sector: "Semiconductors" },
  { market: "NASDAQ", symbol: "MSFT", name: "Microsoft", sector: "Tech" },
  { market: "NASDAQ", symbol: "TSLA", name: "Tesla", sector: "Auto" },
  { market: "NASDAQ", symbol: "AMZN", name: "Amazon", sector: "Consumer" },
  { market: "NASDAQ", symbol: "META", name: "Meta Platforms", sector: "Tech" },
  { market: "NASDAQ", symbol: "GOOGL", name: "Alphabet", sector: "Tech" },
  { market: "NASDAQ", symbol: "AMD", name: "Advanced Micro Devices", sector: "Semiconductors" },
];

const SEED_PLAYERS = [
  { name: "Mugun", type: "human" as const },
  { name: "SubQ-Alpha", type: "agent" as const },
  { name: "Delta-Hedger", type: "agent" as const },
];

async function main() {
  const db = getDb();

  for (const market of MARKETS) {
    await db.insert(markets).values(market).onConflictDoNothing();
  }

  const currencyByMarket = new Map(MARKETS.map((m) => [m.code, m.currency]));
  for (const inst of INSTRUMENTS) {
    await db
      .insert(instruments)
      .values({
        marketCode: inst.market,
        symbol: inst.symbol,
        name: inst.name,
        sector: inst.sector,
        currency: currencyByMarket.get(inst.market) ?? "INR",
      })
      .onConflictDoNothing();
  }

  // Demo owner + players until auth lands.
  let user = (
    await db.select().from(users).where(eq(users.email, "mugun@zrx.local"))
  )[0];
  if (!user) {
    [user] = await db
      .insert(users)
      .values({
        name: "Mugun",
        email: "mugun@zrx.local",
        passwordHash: "seeded-no-auth-yet",
      })
      .returning();
  }

  // Give the seeded owner a real login once (printed below).
  let demoPassword: string | null = null;
  if (user.passwordHash === "seeded-no-auth-yet") {
    demoPassword = "zrx-demo";
    await db
      .update(users)
      .set({ passwordHash: hashPassword(demoPassword) })
      .where(eq(users.id, user.id));
  }
  if (!user.isAdmin) {
    await db.update(users).set({ isAdmin: true }).where(eq(users.id, user.id));
  }

  const playerIds = new Map<string, string>();
  const newKeys: Array<{ name: string; key: string }> = [];
  for (const seed of SEED_PLAYERS) {
    const existing = (
      await db
        .select()
        .from(players)
        .where(
          and(eq(players.ownerUserId, user.id), eq(players.name, seed.name)),
        )
    )[0];
    const player =
      existing ??
      (
        await db
          .insert(players)
          .values({ ownerUserId: user.id, name: seed.name, type: seed.type })
          .returning()
      )[0];
    playerIds.set(seed.name, player.id);

    if (!player.apiKeyHash) {
      const key = `zrx_${randomBytes(24).toString("hex")}`;
      await db
        .update(players)
        .set({ apiKeyHash: hashApiKey(key) })
        .where(eq(players.id, player.id));
      newKeys.push({ name: seed.name, key });
    }

    for (const [currency, cash] of [
      ["INR", "1000000.00"],
      ["USD", "100000.00"],
    ] as const) {
      await db
        .insert(accounts)
        .values({ playerId: player.id, currency, cashBalance: cash })
        .onConflictDoNothing();
    }
  }

  // A default watchlist keeps the poller's active set non-empty.
  const owner = playerIds.get("Mugun")!;
  let watchlist = (
    await db
      .select()
      .from(watchlists)
      .where(and(eq(watchlists.playerId, owner), eq(watchlists.name, "Default")))
  )[0];
  if (!watchlist) {
    [watchlist] = await db
      .insert(watchlists)
      .values({ playerId: owner, name: "Default" })
      .returning();
  }

  const watched = await db
    .select({ id: instruments.id })
    .from(instruments)
    .where(inArray(instruments.symbol, INSTRUMENTS.map((i) => i.symbol)));

  for (const row of watched) {
    await db
      .insert(watchlistItems)
      .values({ watchlistId: watchlist.id, instrumentId: row.id })
      .onConflictDoNothing();
  }

  console.log(
    `Seeded ${MARKETS.length} markets, ${INSTRUMENTS.length} instruments, ` +
      `${SEED_PLAYERS.length} players, ${watched.length} watchlist items.`,
  );

  // Invites for friends (only when none exist yet).
  const existingInvites = await db
    .select({ code: invites.code })
    .from(invites)
    .limit(5);
  if (existingInvites.length === 0) {
    const codes = Array.from(
      { length: 3 },
      () => `ZRX-${randomBytes(3).toString("hex").toUpperCase()}`,
    );
    await db.insert(invites).values(codes.map((code) => ({ code })));
    for (const code of codes) console.log(`Invite code: ${code}`);
  }
  if (demoPassword) {
    console.log(`Demo login: mugun@zrx.local / ${demoPassword}`);
  }

  for (const { name, key } of newKeys) {
    console.log(`API key for ${name}: ${key}  (shown once)`);
  }
  if (newKeys.length > 0) {
    console.log("Store these somewhere safe - only hashes live in the database.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
