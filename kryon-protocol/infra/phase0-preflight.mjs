import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const app = "https://kryonprotocol.live";
const socketUrl = "wss://ws-testnet.kryonprotocol.live";
const defaultOracle = "CDOAKTFECPGLX54H6ST3O3LT6476O27S67W26NYEOC7WDRY4GWCEZQZE";
// A public, funded testnet account supplies the simulation sequence number.
const simulationSource = "GA3SSO6D4YL5W6NDCO5V72BN5PHXC3SOBRAFMDSMUOM7OTXY2S6UAUHF";
const oracle = process.argv[2] ?? defaultOracle;

if (process.argv.length > 3 || !/^C[A-Z2-7]{55}$/.test(oracle)) {
  console.error("Usage: node kryon-protocol/infra/phase0-preflight.mjs [testnet-oracle-contract-id]");
  process.exit(2);
}

async function get(path) {
  const response = await fetch(new URL(path, app), { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function guardedPrice(asset) {
  try {
    const { stdout } = await run("stellar", [
      "contract", "invoke", "--send", "no", "--no-cache",
      "--rpc-url", "https://soroban-testnet.stellar.org",
      "--network-passphrase", "Test SDF Network ; September 2015",
      "--source-account", simulationSource, "--id", oracle,
      "--", "get_price", "--asset", asset,
    ], { timeout: 12_000 });
    const snapshot = JSON.parse(stdout);
    if (snapshot.asset !== asset || !snapshot.price || !snapshot.publish_time) {
      throw new Error("Unexpected snapshot");
    }
    return `${snapshot.price} raw, published ${new Date(snapshot.publish_time * 1000).toISOString()}`;
  } catch (error) {
    const detail = error.stderr?.trim().split("\n").at(-1) || error.message;
    if (/Error\(Contract, #6\)/.test(detail)) throw new Error("StaleOracle (contract error #6)");
    throw new Error(detail);
  }
}

function websocketSubscription() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(socketUrl);
    const channels = ["orderbook:1", "trades:1"];
    let finished = false;
    const timer = setTimeout(() => finish(new Error("No subscription acknowledgment")), 8_000);
    function finish(error) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      ws.close();
      if (error) reject(error);
      else resolve(channels.join(", "));
    }
    ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "subscribe", channels })));
    ws.addEventListener("error", () => finish(new Error(`WebSocket connection failed at ${socketUrl}`)));
    ws.addEventListener("message", ({ data }) => {
      let message;
      try { message = JSON.parse(data); } catch { return; }
      if (message?.type === "subscribed" && channels.every((channel) => message.channels?.includes(channel))) finish();
    });
  });
}

const checks = [
  ["REST testnet and active market", async () => {
    const data = await get("/api/ready?network=testnet");
    if (data.ok !== true || data.network !== "testnet" || !data.markets?.includes("XLM-PERP")) {
      throw new Error("Expected a ready testnet with XLM-PERP active");
    }
    return `XLM-PERP active; WebSocket URL configured: ${data.websocketConfigured === true}`;
  }],
  ...["XLM", "USDC"].map((symbol) => [`${symbol} guarded oracle`, () => guardedPrice(symbol)]),
  ["Two-sided book", async () => {
    const { bids, asks } = await get("/api/markets/1/orderbook?network=testnet");
    if (!Array.isArray(bids) || !Array.isArray(asks)) throw new Error("Unexpected order book response");
    if (!bids.length || !asks.length) throw new Error(`${bids.length} bid levels, ${asks.length} ask levels`);
    return `${bids.length} bid levels, ${asks.length} ask levels; execution still needs a signed rehearsal`;
  }],
  ["WebSocket subscription", websocketSubscription],
  ["Reported market trades", async () => {
    const trades = await get("/api/markets/1/trades?limit=5&network=testnet");
    if (!Array.isArray(trades)) throw new Error("Unexpected market trades response");
    return `${trades.length} returned; this endpoint is not proof of confirmed settlement`;
  }],
];

console.log(`Kryon Phase 0 preflight | ${new Date().toISOString()}`);
console.log(`Oracle: ${oracle} (${oracle === defaultOracle ? "documented v4 address; verify runtime wiring" : "operator-supplied address"})`);

const results = await Promise.allSettled(checks.map(([, check]) => check()));
for (const [index, result] of results.entries()) {
  const [label] = checks[index];
  const detail = result.status === "fulfilled" ? result.value : result.reason.message;
  console.log(`${result.status === "fulfilled" ? "OK" : "BLOCKED"} ${label}: ${detail}`);
}

console.log("Phase 0 also requires a witnessed signed testnet open, reduce-only close, and withdrawal with matching on-chain receipts.");
process.exitCode = results.some((result) => result.status === "rejected") ? 1 : 0;
