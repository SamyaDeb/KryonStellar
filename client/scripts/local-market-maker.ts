#!/usr/bin/env tsx
/**
 * local-market-maker.ts — keeps the order book moving on a developer machine.
 *
 * The book is built from resting rows in "Order", so with no traders it is
 * empty. This quotes both sides around the XLM reference price and prints small
 * trades, writing straight to the database.
 *
 * LOCAL ONLY. The orders are unsigned and can never settle, so this must not
 * reach a database that real traders see. Production Postgres is also on
 * 127.0.0.1 (on the VM), so the host alone proves nothing: the database name
 * must end in `_local` too.
 *
 * It owns a fixed set of rows and only ever updates them, so the tables stay
 * the same size however long it runs.
 *
 * Usage: npm run dev:maker      (reads DATABASE_URL from .env.local)
 */

import { neon } from "../lib/sql";
import { MARKETS } from "../config";

const MAKER = "LOCAL_DEMO_MAKER";
const TAKER = "LOCAL_DEMO_TAKER";
const market = MARKETS["XLM-PERP"];

/** Prices are handled in ticks of 0.0001 so no float ever reaches the database. */
const TICKS_PER_UNIT = 10_000;
const PRICE_PER_TICK = 10n ** 14n; // 1e18 price precision / 1e4
const AMOUNT_PRECISION = 10n ** 7n;

const STEP_MS = 900;
const PRICE_REFRESH_MS = 3_000;
const FILL_SLOTS = 300;

function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const { hostname, pathname } = new URL(url);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname) || !pathname.endsWith("_local")) {
    throw new Error(`Refusing to write demo orders to ${hostname}${pathname}: need a local database named *_local`);
  }
  return url;
}

const sql = neon(databaseUrl());
const priceRaw = (tick: number) => (BigInt(tick) * PRICE_PER_TICK).toString();
const sizeRaw = (xlm: number) => (BigInt(xlm) * AMOUNT_PRECISION).toString();
const rand = (min: number, max: number) => min + Math.random() * (max - min);

// Dense near the spread, sparser out to about 0.012, so the terminal's 0.0001
// and 0.001 groupings both fill all ten rows.
const OFFSETS = [...Array.from({ length: 16 }, (_, i) => i), ...Array.from({ length: 36 }, (_, i) => 18 + i * 3)];
const quoteSize = (offset: number) => Math.round(rand(400, 5_200) * (1 + offset / 45));

/** One resting order. The row is reused for as long as the script runs. */
interface Quote {
  nonce: number;
  isLong: boolean;
  offset: number;
  size: number;
}
const quotes: Quote[] = [true, false].flatMap((isLong, side) =>
  OFFSETS.map((offset, i) => ({ nonce: 1 + side * 1_000 + i, isLong, offset, size: quoteSize(offset) }))
);

/** The taker has one order per direction; the tape reads a print's side from it. */
const takerNonce = (buy: boolean) => (buy ? 1 : 2);

let mid = 1130;
let target = mid;
let fillSlot = 0;

const tickOf = (q: Quote) => (q.isLong ? mid - q.offset : mid + 1 + q.offset);

async function refreshPrice() {
  try {
    const res = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${market.priceSourceSymbol}`, {
      signal: AbortSignal.timeout(4_000),
    });
    const price = Number(((await res.json()) as { price?: string }).price);
    if (price > 0) target = Math.round(price * TICKS_PER_UNIT);
  } catch {
    /* keep quoting around the last price */
  }
}

/** Write the whole book in one statement, so readers never see it half moved. */
async function writeQuotes(cancelled = false) {
  const params: unknown[] = [];
  const values = quotes.map((q) => {
    const at = params.length;
    params.push(`${MAKER}:${q.nonce}`, q.isLong, sizeRaw(q.size), priceRaw(tickOf(q)), q.nonce);
    return `($${at + 1}, '${MAKER}', ${market.marketId}, $${at + 2}, $${at + 3}, $${at + 4}, false, $${at + 5}, 0, ${cancelled}, NOW())`;
  });
  await sql.query(
    `INSERT INTO "Order" (id, owner, "marketId", "isLong", size, "limitPrice", "reduceOnly", nonce, "expiryTs", cancelled, "updatedAt")
     VALUES ${values.join(",")}
     ON CONFLICT (id) DO UPDATE SET size = EXCLUDED.size, "limitPrice" = EXCLUDED."limitPrice",
       cancelled = EXCLUDED.cancelled, "updatedAt" = NOW()`,
    params
  );
}

/** A demo taker lifts part of the best quote, which prints on the tape. */
async function trade(buy: boolean) {
  const best = quotes.find((q) => q.isLong !== buy && q.offset === 0)!;
  const size = Math.max(1, Math.min(best.size, Math.round(rand(40, 2_600))));
  const price = priceRaw(tickOf(best));
  best.size -= size;
  if (best.size < 50) best.size = quoteSize(0);
  fillSlot = (fillSlot + 1) % FILL_SLOTS;
  await sql`
    INSERT INTO "Fill" (network, "marketId", maker, "makerNonce", taker, "takerNonce", "fillSize", "fillPrice", "txHash", ledger)
    VALUES ('testnet', ${market.marketId}, ${MAKER}, ${fillSlot}, ${TAKER}, ${takerNonce(buy)}, ${sizeRaw(size)}, ${price}, ${`local-demo-${fillSlot}`}, 0)
    ON CONFLICT (network, "txHash", maker, "makerNonce", taker, "takerNonce")
    DO UPDATE SET "fillSize" = EXCLUDED."fillSize", "fillPrice" = EXCLUDED."fillPrice", "createdAt" = CURRENT_TIMESTAMP`;
  await sql`
    UPDATE "Market" SET "lastPrice" = ${price}, "lastOraclePrice" = ${priceRaw(mid)}, "updatedAt" = NOW(),
      volume = (SELECT COALESCE(SUM("fillSize"::numeric), 0)::text FROM "Fill" WHERE "marketId" = ${market.marketId})
    WHERE id = ${market.marketId}`;
}

async function setUp() {
  await sql`
    INSERT INTO "Market" (id, symbol, "settlementAsset", active, "updatedAt")
    VALUES (${market.marketId}, ${market.symbol}, ${market.settlementAsset}, true, NOW())
    ON CONFLICT (id) DO NOTHING`;
  for (const address of [MAKER, TAKER]) {
    await sql`INSERT INTO "Account" (address, "updatedAt") VALUES (${address}, NOW()) ON CONFLICT (address) DO NOTHING`;
  }
  // Fully filled, so neither ever rests on the book.
  for (const buy of [true, false]) {
    await sql`
      INSERT INTO "Order" (id, owner, "marketId", "isLong", size, "limitPrice", "reduceOnly", nonce, "expiryTs", "filledSize", "updatedAt")
      VALUES (${`${TAKER}:${takerNonce(buy)}`}, ${TAKER}, ${market.marketId}, ${buy}, '1', '1', false, ${takerNonce(buy)}, 0, '1', NOW())
      ON CONFLICT (id) DO NOTHING`;
  }
}

let stopping = false;

async function main() {
  await setUp();
  await refreshPrice();
  mid = target;
  await writeQuotes();
  console.log(`✓ local market maker quoting ${market.symbol} around ${(mid / TICKS_PER_UNIT).toFixed(4)}`);

  const priceTimer = setInterval(refreshPrice, PRICE_REFRESH_MS);
  while (!stopping) {
    try {
      // Follow the reference price one tick at a time, with a little noise.
      if (mid !== target) mid += Math.sign(target - mid);
      else if (Math.random() < 0.3) mid += Math.random() < 0.5 ? 1 : -1;
      for (const q of quotes) if (Math.random() < 0.12) q.size = quoteSize(q.offset);
      if (Math.random() < 0.75) await trade(Math.random() < 0.5);
      await writeQuotes();
    } catch (e) {
      console.error("[maker]", e instanceof Error ? e.message : e);
    }
    await new Promise((r) => setTimeout(r, STEP_MS));
  }
  clearInterval(priceTimer);
  await writeQuotes(true); // leave no stale quotes on the book
  await sql.end();
}

for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => { stopping = true; });
main().catch((e) => {
  console.error("❌ ", e instanceof Error ? e.message : e);
  process.exit(1);
});
