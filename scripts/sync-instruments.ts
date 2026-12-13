import "./env";

import { getDb } from "../src/lib/db";
import { instruments } from "../src/lib/db/schema";

type MarketCode = "NSE" | "BSE" | "NYSE" | "NASDAQ";
type Row = {
  market: MarketCode;
  symbol: string;
  name: string;
  sector?: string | null;
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

async function fetchText(
  url: string,
  headers: Record<string, string> = {},
): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "*/*", ...headers },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function cleanName(name: string) {
  return name
    .replace(/\s*-\s*(Common Stock|Class [A-Z]|Ordinary Shares?|Depositary.*)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------- NSE -------------------------------- */

async function nseRows(): Promise<Row[]> {
  const csv = await fetchText(
    "https://archives.nseindia.com/content/equities/EQUITY_L.csv",
  );
  const rows: Row[] = [];
  for (const line of csv.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [symbol, name, series] = line.split(",");
    if (!symbol || series?.trim() !== "EQ") continue;
    rows.push({
      market: "NSE",
      symbol: `${symbol.trim()}.NS`,
      name: cleanName(name ?? symbol),
    });
  }
  return rows;
}

/* ------------------------------- BSE -------------------------------- */

async function bseRows(nse: Row[]): Promise<{ rows: Row[]; source: string }> {
  // The BSE API blocks non-browser traffic, but the daily bhavcopy CSV is
  // public. Walk back from today until a trading day is found.
  const base =
    "https://www.bseindia.com/download/BhavCopy/Equity/BhavCopy_BSE_CM_0_0_0_";

  for (let back = 0; back < 10; back++) {
    const day = new Date(Date.now() - back * 86_400_000);
    const stamp = day.toISOString().slice(0, 10).replace(/-/g, "");
    try {
      const csv = await fetchText(`${base}${stamp}_F_0000.CSV`, {
        Referer: "https://www.bseindia.com/",
      });
      const lines = csv.split(/\r?\n/).filter(Boolean);
      const header = lines[0].split(",");
      const idx = (col: string) => header.indexOf(col);
      const iType = idx("FinInstrmTp");
      const iSym = idx("TckrSymb");
      const iName = idx("FinInstrmNm");

      const rows: Row[] = [];
      for (const line of lines.slice(1)) {
        const cells = line.split(",");
        if (cells[iType] !== "STK") continue;
        const symbol = cells[iSym]?.trim();
        const name = cells[iName]?.trim();
        if (!symbol || !name) continue;
        rows.push({
          market: "BSE",
          symbol: `${symbol}.BO`,
          name: cleanName(name),
        });
      }
      if (rows.length > 100) {
        return { rows, source: `bhavcopy ${stamp}` };
      }
    } catch {
      // Not a trading day (or blocked) - try the previous day.
    }
  }

  // Last resort: mirror the NSE list onto BSE.
  return {
    rows: nse.map((r) => ({
      market: "BSE" as const,
      symbol: r.symbol.replace(/\.NS$/, ".BO"),
      name: r.name,
    })),
    source: "nse-mirror",
  };
}

/* --------------------------- US exchanges --------------------------- */

function parsePipeFile(text: string) {
  const [header, ...lines] = text.split(/\r?\n/).filter(Boolean);
  const columns = header.split("|").map((c) => c.trim());
  return lines
    .filter((l) => !l.startsWith("File Creation Time"))
    .map((line) => {
      const cells = line.split("|");
      const record: Record<string, string> = {};
      columns.forEach((c, i) => (record[c] = (cells[i] ?? "").trim()));
      return record;
    });
}

const yahooUsSymbol = (symbol: string) => symbol.replace(/\./g, "-");

async function nasdaqRows(): Promise<Row[]> {
  const text = await fetchText(
    "https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt",
  );
  return parsePipeFile(text)
    .filter((r) => r["Test Issue"] === "N" && r.Symbol && r["Security Name"])
    .map((r) => ({
      market: "NASDAQ" as const,
      symbol: yahooUsSymbol(r.Symbol),
      name: cleanName(r["Security Name"]),
    }));
}

async function nyseRows(): Promise<Row[]> {
  const text = await fetchText(
    "https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt",
  );
  return parsePipeFile(text)
    .filter(
      (r) =>
        r["Test Issue"] === "N" &&
        r.Exchange === "N" && // NYSE
        r["ACT Symbol"] &&
        r["Security Name"],
    )
    .map((r) => ({
      market: "NYSE" as const,
      symbol: yahooUsSymbol(r["ACT Symbol"]),
      name: cleanName(r["Security Name"]),
    }));
}

/* ------------------------------- main ------------------------------- */

async function main() {
  const db = getDb();

  const results: Array<{ name: string; rows: Row[]; source?: string }> = [];

  const nse = await nseRows().catch((e) => {
    console.error("NSE failed:", e.message);
    return [] as Row[];
  });
  results.push({ name: "NSE", rows: nse });

  const bse = await bseRows(nse).catch((e) => {
    console.error("BSE failed:", e.message);
    return { rows: [] as Row[], source: "failed" };
  });
  results.push({ name: "BSE", rows: bse.rows, source: bse.source });

  const [nasdaq, nyse] = await Promise.all([
    nasdaqRows().catch((e) => {
      console.error("NASDAQ failed:", e.message);
      return [] as Row[];
    }),
    nyseRows().catch((e) => {
      console.error("NYSE failed:", e.message);
      return [] as Row[];
    }),
  ]);
  results.push({ name: "NASDAQ", rows: nasdaq });
  results.push({ name: "NYSE", rows: nyse });

  const all = results.flatMap((r) => r.rows);

  // De-duplicate by (market, symbol).
  const seen = new Set<string>();
  const unique = all.filter((r) => {
    const key = `${r.market}:${r.symbol}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (let i = 0; i < unique.length; i += 500) {
    await db
      .insert(instruments)
      .values(
        unique.slice(i, i + 500).map((r) => ({
          marketCode: r.market,
          symbol: r.symbol,
          name: r.name,
          currency: r.market === "NSE" || r.market === "BSE" ? ("INR" as const) : ("USD" as const),
          sector: r.sector ?? null,
        })),
      )
      .onConflictDoNothing();
  }

  for (const r of results) {
    console.log(
      `${r.name}: ${r.rows.length}${r.source ? ` (${r.source})` : ""}`,
    );
  }
  console.log(`Upserted ${unique.length} unique instruments.`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
