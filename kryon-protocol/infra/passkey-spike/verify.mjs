import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { promisify } from "node:util";
import { build } from "esbuild";
import { PasskeyServer } from "passkey-kit/server";
import { chromium } from "playwright-core";
import { rpc, StrKey, xdr } from "@stellar/stellar-sdk";

const exec = promisify(execFile);
const rpcUrl = "https://soroban-testnet.stellar.org";
const horizon = "https://horizon-testnet.stellar.org";
const channelsUrl = "https://channels.openzeppelin.com/testnet";
const usdc = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
const issuer = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const amount = 2_500_000n;
const keyDir = process.env.KRYON_PHASE0_KEYS_DIR;
assert(keyDir, "Set KRYON_PHASE0_KEYS_DIR to a Stellar CLI config directory with phase0-maker and phase0-trader testnet identities");

async function stellar(args) {
  return exec("stellar", [...args.slice(0, 2), "--config-dir", keyDir, ...args.slice(2)], { timeout: 40_000 });
}

async function json(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
  return response.json();
}

async function usdcBalance(address) {
  const data = await json(`${horizon}/accounts/${address}`);
  const line = data.balances.find((item) => item.asset_code === "USDC" && item.asset_issuer === issuer);
  assert(line?.is_authorized, "Expected an authorized testnet USDC trustline");
  return BigInt(line.balance.replace(".", ""));
}

async function receipt(hash) {
  assert(/^[a-f0-9]{64}$/.test(hash), "Expected a transaction hash");
  const result = await json(rpcUrl, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction", params: { hash } }) });
  assert.equal(result.result?.status, "SUCCESS", "Testnet RPC did not confirm success");
  const envelope = xdr.TransactionEnvelope.fromXDR(result.result.envelopeXdr, "base64");
  return { hash, ledger: result.result.ledger, envelope: envelope.switch().name, url: `https://stellar.expert/explorer/testnet/tx/${hash}` };
}

const maker = (await stellar(["keys", "address", "phase0-maker"])).stdout.trim();
const recipient = (await stellar(["keys", "address", "phase0-trader"])).stdout.trim();
assert(StrKey.isValidEd25519PublicKey(maker) && StrKey.isValidEd25519PublicKey(recipient) && maker !== recipient);
const [makerBefore, recipientBefore] = await Promise.all([usdcBalance(maker), usdcBalance(recipient)]);
assert(makerBefore >= amount, "Phase 0 maker needs at least 0.25 test USDC");
const { sequence } = await new rpc.Server(rpcUrl).getLatestLedger();
console.log(`Testnet SDK decoded latest ledger ${sequence}`);

const built = await build({ entryPoints: [new URL("./browser.mjs", import.meta.url).pathname],
  bundle: true, platform: "browser", format: "esm", write: false });
const site = createServer((req, res) => {
  if (req.url === "/browser.js") {
    res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" });
    res.end(built.outputFiles[0].contents);
  } else if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store" });
    res.end('<!doctype html><html lang="en"><title>Kryon passkey testnet verification</title><script type="module" src="/browser.js"></script></html>');
  } else {
    res.writeHead(404).end();
  }
});

await new Promise((resolve, reject) => site.once("error", reject).listen(0, "127.0.0.1", resolve));
const origin = `http://localhost:${site.address().port}`;
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(`Browser module error: ${error.message}`));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", { options: {
    protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true,
    isUserVerified: true, automaticPresenceSimulation: true,
  } });
  const apiKey = process.env.CHANNELS_API_KEY ?? (await json(`${channelsUrl}/gen`)).apiKey;
  assert(typeof apiKey === "string" && apiKey.length > 0, "Channels did not issue a testnet key");
  const relayer = new PasskeyServer({ rpcUrl, networkPassphrase: "Test SDF Network ; September 2015",
    relayer: { baseUrl: channelsUrl, apiKey } });
  async function submit(xdrEnvelope) {
    const result = await relayer.send(xdrEnvelope);
    if (!result.success) throw new Error(`Channels ${result.error.code}: ${result.error.message}`);
    return receipt(result.hash);
  }
  const credentials = async () => (await cdp.send("WebAuthn.getCredentials", { authenticatorId })).credentials;

  await page.goto(origin);
  await page.waitForFunction(() => Boolean(globalThis.kryonPhase1), undefined, { timeout: 15_000 });
  assert(await page.evaluate(() => window.isSecureContext));
  const created = await page.evaluate(() => globalThis.kryonPhase1.create());
  assert(StrKey.isValidContract(created.contractId));
  const deployment = await submit(created.xdr);
  const birth = await page.evaluate((hash) => globalThis.kryonPhase1.confirm(hash), deployment.hash);
  const registered = await credentials();
  assert.equal(registered.length, 1);
  console.log(JSON.stringify({ step: "wallet deployment", wallet: created.contractId, ...deployment }));

  await page.reload();
  await page.waitForFunction(() => Boolean(globalThis.kryonPhase1), undefined, { timeout: 15_000 });
  const connected = await page.evaluate((keyId) => globalThis.kryonPhase1.reconnect(keyId), birth.keyId);
  assert.equal(connected, created.contractId);
  const reconnected = await credentials();
  assert.equal(reconnected.length, 1);
  assert(reconnected[0].signCount > registered[0].signCount, "Reconnect did not produce an authenticator assertion");
  console.log(JSON.stringify({ step: "reconnected after reload", wallet: connected, rpId: "localhost", authenticator: "Chromium virtual WebAuthn" }));

  const fundingProcess = await stellar(["contract", "invoke", "--network", "testnet", "--source-account", "phase0-maker",
    "--id", usdc, "--send", "yes", "--", "transfer", "--from", maker, "--to", connected, "--amount", String(amount)]);
  const fundingHash = fundingProcess.stderr.match(/\/testnet\/tx\/([a-f0-9]{64})/)?.[1];
  const funding = await receipt(fundingHash ?? "");
  console.log(JSON.stringify({ step: "fund smart wallet", from: maker, to: connected, amountRaw: String(amount), ...funding }));

  const transferXdr = await page.evaluate((input) => globalThis.kryonPhase1.signUsdc(input), { recipient, amount: String(amount) });
  const signed = await credentials();
  assert(signed[0].signCount > reconnected[0].signCount, "Transfer did not produce an authenticator assertion");
  const transfer = await submit(transferXdr);
  console.log(JSON.stringify({ step: "passkey-authorized transfer", from: connected, to: recipient, amountRaw: String(amount), ...transfer }));
  let recipientAfter;
  for (let attempt = 0; attempt < 6; attempt++) {
    recipientAfter = await usdcBalance(recipient);
    if (recipientAfter === recipientBefore + amount) break;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  assert.equal(recipientAfter, recipientBefore + amount, "Recipient trustline balance did not increase by 0.25 test USDC");
  console.log(JSON.stringify({ step: "recipient balance verified", recipient, beforeRaw: String(recipientBefore), afterRaw: String(recipientAfter) }));
} finally {
  await browser?.close();
  await new Promise((resolve) => site.close(resolve));
}
