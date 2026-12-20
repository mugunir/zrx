import {
  boolean,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export const currencyEnum = pgEnum("currency", ["INR", "USD"]);
export const playerTypeEnum = pgEnum("player_type", ["human", "agent"]);
export const orderSideEnum = pgEnum("order_side", ["buy", "sell"]);
export const orderTypeEnum = pgEnum("order_type", [
  "market",
  "limit",
  "sl",
  "sl_m",
]);
export const orderStatusEnum = pgEnum("order_status", [
  "open",
  "partially_filled",
  "filled",
  "cancelled",
  "rejected",
]);
export const ledgerReasonEnum = pgEnum("ledger_reason", [
  "initial_grant",
  "trade",
  "commission",
  "fx",
  "reset",
]);
export const gttStatusEnum = pgEnum("gtt_status", [
  "active",
  "triggered",
  "cancelled",
  "expired",
  "rejected",
]);
export const triggerDirectionEnum = pgEnum("trigger_direction", [
  "above",
  "below",
]);
export const alertDirectionEnum = pgEnum("alert_direction", ["above", "below"]);
export const alertStatusEnum = pgEnum("alert_status", [
  "active",
  "triggered",
  "cancelled",
]);

/* ------------------------------------------------------------------ */
/* Identity                                                            */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const invites = pgTable("invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  usedByUserId: uuid("used_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  usedAt: timestamp("used_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** One-time password reset links, issued by an admin. */
export const passwordResets = pgTable("password_resets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const players = pgTable("players", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerUserId: uuid("owner_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: playerTypeEnum("type").notNull().default("human"),
  /** SHA-256 of the agent API key. Null for human players. */
  apiKeyHash: text("api_key_hash"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    currency: currencyEnum("currency").notNull(),
    cashBalance: numeric("cash_balance", { precision: 20, scale: 2 })
      .notNull()
      .default("0"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("accounts_player_currency_idx").on(t.playerId, t.currency)],
);

/* ------------------------------------------------------------------ */
/* Markets                                                             */
/* ------------------------------------------------------------------ */

export const markets = pgTable("markets", {
  /** NSE | BSE | NYSE | NASDAQ */
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  timezone: text("timezone").notNull(),
  opensAt: text("opens_at").notNull(),
  closesAt: text("closes_at").notNull(),
  currency: currencyEnum("currency").notNull(),
});

export const instruments = pgTable(
  "instruments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    marketCode: text("market_code")
      .notNull()
      .references(() => markets.code),
    symbol: text("symbol").notNull(),
    name: text("name").notNull(),
    currency: currencyEnum("currency").notNull(),
    sector: text("sector"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("instruments_market_symbol_idx").on(t.marketCode, t.symbol),
  ],
);

/** Latest known tick per instrument (written by the poller). */
export const quotes = pgTable("quotes", {
  instrumentId: uuid("instrument_id")
    .primaryKey()
    .references(() => instruments.id, { onDelete: "cascade" }),
  price: numeric("price", { precision: 20, scale: 4 }).notNull(),
  prevClose: numeric("prev_close", { precision: 20, scale: 4 }),
  changePct: numeric("change_pct", { precision: 10, scale: 4 }),
  /** Exchange timestamp of the tick. */
  asOf: timestamp("as_of", { withTimezone: true }).notNull(),
  /** When our poller last fetched it (freshness for order fills). */
  polledAt: timestamp("polled_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const candles = pgTable(
  "candles",
  {
    instrumentId: uuid("instrument_id")
      .notNull()
      .references(() => instruments.id, { onDelete: "cascade" }),
    /** "1m" | "5m" | "1d" */
    interval: text("interval").notNull(),
    ts: timestamp("ts", { withTimezone: true }).notNull(),
    open: numeric("open", { precision: 20, scale: 4 }).notNull(),
    high: numeric("high", { precision: 20, scale: 4 }).notNull(),
    low: numeric("low", { precision: 20, scale: 4 }).notNull(),
    close: numeric("close", { precision: 20, scale: 4 }).notNull(),
    volume: numeric("volume", { precision: 24, scale: 4 }),
  },
  (t) => [primaryKey({ columns: [t.instrumentId, t.interval, t.ts] })],
);

export const fxRates = pgTable("fx_rates", {
  /** e.g. "USDINR" */
  pair: text("pair").primaryKey(),
  rate: numeric("rate", { precision: 20, scale: 6 }).notNull(),
  asOf: timestamp("as_of", { withTimezone: true }).notNull(),
});

/* ------------------------------------------------------------------ */
/* Trading                                                             */
/* ------------------------------------------------------------------ */

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    instrumentId: uuid("instrument_id")
      .notNull()
      .references(() => instruments.id),
    side: orderSideEnum("side").notNull(),
    type: orderTypeEnum("type").notNull(),
    qty: numeric("qty", { precision: 20, scale: 4 }).notNull(),
    limitPrice: numeric("limit_price", { precision: 20, scale: 4 }),
    /** Price that arms a stop-loss order. */
    triggerPrice: numeric("trigger_price", { precision: 20, scale: 4 }),
    status: orderStatusEnum("status").notNull().default("open"),
    filledQty: numeric("filled_qty", { precision: 20, scale: 4 })
      .notNull()
      .default("0"),
    avgFillPrice: numeric("avg_fill_price", { precision: 20, scale: 4 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    filledAt: timestamp("filled_at", { withTimezone: true }),
  },
  (t) => [index("orders_account_status_idx").on(t.accountId, t.status)],
);

export const fills = pgTable("fills", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  qty: numeric("qty", { precision: 20, scale: 4 }).notNull(),
  price: numeric("price", { precision: 20, scale: 4 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const positions = pgTable(
  "positions",
  {
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    instrumentId: uuid("instrument_id")
      .notNull()
      .references(() => instruments.id),
    qty: numeric("qty", { precision: 20, scale: 4 }).notNull().default("0"),
    avgCost: numeric("avg_cost", { precision: 20, scale: 4 })
      .notNull()
      .default("0"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.instrumentId] })],
);

export const cashLedger = pgTable("cash_ledger", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  delta: numeric("delta", { precision: 20, scale: 2 }).notNull(),
  reason: ledgerReasonEnum("reason").notNull(),
  /** Order / fill / reset id this entry refers to. */
  refId: uuid("ref_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Good-Till-Triggered orders: rest until the trigger price is crossed. */export const gttOrders = pgTable(
  "gtt_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    instrumentId: uuid("instrument_id")
      .notNull()
      .references(() => instruments.id),
    side: orderSideEnum("side").notNull(),
    /** The order placed once triggered. */
    orderType: orderTypeEnum("order_type").notNull(),
    qty: numeric("qty", { precision: 20, scale: 4 }).notNull(),
    limitPrice: numeric("limit_price", { precision: 20, scale: 4 }),
    triggerPrice: numeric("trigger_price", { precision: 20, scale: 4 }).notNull(),
    triggerDirection: triggerDirectionEnum("trigger_direction").notNull(),
    status: gttStatusEnum("status").notNull().default("active"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    triggeredAt: timestamp("triggered_at", { withTimezone: true }),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("gtt_account_status_idx").on(t.accountId, t.status)],
);

/* ------------------------------------------------------------------ */
/* Price alerts                                                        */
/* ------------------------------------------------------------------ */

export const priceAlerts = pgTable(
  "price_alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    instrumentId: uuid("instrument_id")
      .notNull()
      .references(() => instruments.id, { onDelete: "cascade" }),
    direction: alertDirectionEnum("direction").notNull(),
    price: numeric("price", { precision: 20, scale: 4 }).notNull(),
    status: alertStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    triggeredAt: timestamp("triggered_at", { withTimezone: true }),
  },
  (t) => [index("alerts_player_status_idx").on(t.playerId, t.status)],
);

/* ------------------------------------------------------------------ */
/* Extras                                                              */
/* ------------------------------------------------------------------ */

export const watchlists = pgTable("watchlists", {
  id: uuid("id").primaryKey().defaultRandom(),
  playerId: uuid("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const watchlistItems = pgTable(
  "watchlist_items",
  {
    watchlistId: uuid("watchlist_id")
      .notNull()
      .references(() => watchlists.id, { onDelete: "cascade" }),
    instrumentId: uuid("instrument_id")
      .notNull()
      .references(() => instruments.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.watchlistId, t.instrumentId] })],
);

export const portfolioSnapshots = pgTable(
  "portfolio_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    ts: timestamp("ts", { withTimezone: true }).notNull(),
    equity: numeric("equity", { precision: 20, scale: 2 }).notNull(),
    cash: numeric("cash", { precision: 20, scale: 2 }).notNull(),
  },
  (t) => [index("snapshots_account_ts_idx").on(t.accountId, t.ts)],
);

/* ------------------------------------------------------------------ */
/* Seasons                                                             */
/* ------------------------------------------------------------------ */

export const seasons = pgTable("seasons", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Equity each player had when a season started (return baseline). */
export const seasonEntries = pgTable(
  "season_entries",
  {
    seasonId: uuid("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    startEquity: numeric("start_equity", { precision: 20, scale: 2 }).notNull(),
    /** Frozen when the season ends, so standings survive forever. */
    endEquity: numeric("end_equity", { precision: 20, scale: 2 }),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.seasonId, t.playerId] })],
);

/* ------------------------------------------------------------------ */
/* Inferred types                                                      */
/* ------------------------------------------------------------------ */

export type User = typeof users.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type Instrument = typeof instruments.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Fill = typeof fills.$inferSelect;
export type Position = typeof positions.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
