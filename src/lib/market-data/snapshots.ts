import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  accounts,
  portfolioSnapshots,
  positions,
  quotes,
} from "@/lib/db/schema";

/**
 * Write one equity snapshot per account. Equity is expressed in the
 * account's own currency (cash + holdings at the latest quote).
 */
export async function runSnapshots() {
  const db = getDb();
  const ts = new Date();

  const [accountRows, positionRows] = await Promise.all([
    db.select().from(accounts),
    db
      .select({
        accountId: positions.accountId,
        qty: positions.qty,
        ltp: quotes.price,
      })
      .from(positions)
      .leftJoin(quotes, eq(quotes.instrumentId, positions.instrumentId)),
  ]);

  const holdings = new Map<string, number>();
  for (const p of positionRows) {
    holdings.set(
      p.accountId,
      (holdings.get(p.accountId) ?? 0) + Number(p.qty) * Number(p.ltp ?? 0),
    );
  }

  for (const account of accountRows) {
    const cash = Number(account.cashBalance);
    const equity = cash + (holdings.get(account.id) ?? 0);
    await db.insert(portfolioSnapshots).values({
      accountId: account.id,
      ts,
      equity: equity.toFixed(2),
      cash: cash.toFixed(2),
    });
  }

  return { accounts: accountRows.length, ts: ts.toISOString() };
}
