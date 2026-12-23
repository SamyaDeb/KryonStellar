import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { chromium } from "playwright-core";
import { StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { amount, horizonUrl, issuer, passphrase, usdc } from "./onboarding-config.mjs";

const run = promisify(execFile);
const keyDir = process.env.KRYON_PHASE0_KEYS_DIR;
const inviteFile = process.env.KRYON_ONBOARD_INVITE_FILE;
assert(keyDir && inviteFile, "Set the CLI key directory and private onboarding invite file");
const invite = readFileSync(inviteFile, "utf8");
assert(/^[a-f0-9]{64}$/.test(invite));
const recovery = process.env.KRYON_RESUME_VIRTUAL_FILE && JSON.parse(readFileSync(process.env.KRYON_RESUME_VIRTUAL_FILE, "utf8"));
const origin = "https://kryonprotocol.live";
const stellar = (...args) => run("stellar", [...args.slice(0, 2), "--config-dir", keyDir, ...args.slice(2)], { timeout: 40_000 });
const maker = (await stellar("keys", "address", "phase0-maker")).stdout.trim();
const trader = (await stellar("keys", "address", "phase0-trader")).stdout.trim();
assert(StrKey.isValidEd25519PublicKey(maker) && StrKey.isValidEd25519PublicKey(trader));

async function usdcBalance(address) {
  const res = await fetch(`${horizonUrl}/accounts/${address}`, { signal: AbortSignal.timeout(10_000) });
  assert(res.ok);
  const data = await res.json();
  const line = data.balances.find((item) => item.asset_code === "USDC" && item.asset_issuer === issuer);
  assert(line?.is_authorized);
  return BigInt(line.balance.replace(".", ""));
}

async function receipt(hash, feeBump) {
  assert(/^[a-f0-9]{64}$/.test(hash));
  const res = await fetch(`${horizonUrl}/transactions/${hash}`, { signal: AbortSignal.timeout(10_000) });
  assert(res.ok);
  const data = await res.json();
  assert.equal(data.successful, true);
  assert.equal(Boolean(data.fee_bump_transaction), feeBump);
  return { hash, ledger: data.ledger, feeBump };
}

const before = await usdcBalance(trader);
assert((await usdcBalance(maker)) >= amount);
const browser = await chromium.launch({ channel: "chrome", headless: true });
let page;
try {
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, storageState: recovery?.browserState });
  page.on("pageerror", (error) => console.error(`Browser error: ${error.message}`));
  page.on("request", (request) => {
    if (request.method() !== "POST" || request.url() !== `${origin}/onboarding/session`) return;
    const body = request.postDataJSON();
    if (body?.action !== "transfer") return;
    const [op] = TransactionBuilder.fromXDR(body.envelope, passphrase).operations;
    console.log(JSON.stringify({ step: "transfer authorization shape", credentials: op.auth.map((entry) => ({
      kind: entry.credentials().switch().name, root: entry.rootInvocation().function().switch().name,
      nested: entry.rootInvocation().subInvocations().length,
    })) }));
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", { options: {
    protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true,
    isUserVerified: true, automaticPresenceSimulation: true,
  } });
  const signCount = async () => (await cdp.send("WebAuthn.getCredentials", { authenticatorId })).credentials[0]?.signCount;
  for (const credential of recovery?.credentials ?? []) await cdp.send("WebAuthn.addCredential", { authenticatorId, credential });
  assert((await page.goto(`${origin}/onboarding`)).ok());
  await page.evaluate((value) => sessionStorage.setItem("kryon-onboard-invite", value), invite);
  await page.reload();
  if (!recovery) await page.getByRole("button", { name: "Create passkey wallet" }).click();
  await page.getByRole("link", { name: "Wallet deployment receipt" }).waitFor({ timeout: 90_000 });
  const wallet = (await page.locator("#wallet").textContent()).trim();
  assert(StrKey.isValidContract(wallet));
  assert.equal((await page.locator("#recipient").textContent()).trim(), trader);
  const deploy = (await page.locator("#deployment").getAttribute("href")).split("/").at(-1);
  console.log(JSON.stringify({ step: "wallet deployment on live origin", wallet, ...await receipt(deploy, true) }));
  const registered = await signCount();
  if (process.env.KRYON_VIRTUAL_RECOVERY_FILE) {
    const { credentials } = await cdp.send("WebAuthn.getCredentials", { authenticatorId });
    const browserState = await page.context().storageState({ indexedDB: true });
    writeFileSync(process.env.KRYON_VIRTUAL_RECOVERY_FILE, JSON.stringify({ credentials, browserState }), { flag: "wx", mode: 0o600 });
  }
  await page.reload();
  await page.getByRole("button", { name: "Reconnect passkey" }).click();
  await page.getByText(/Passkey reconnected/).waitFor({ timeout: 60_000 });
  assert((await signCount()) > registered);
  console.log(JSON.stringify({ step: "reconnected after reload", wallet, rpId: new URL(origin).hostname }));

  if (!recovery) {
    const funding = await stellar("contract", "invoke", "--network", "testnet", "--send", "yes", "--source-account", "phase0-maker",
      "--id", usdc, "--", "transfer", "--from", maker, "--to", wallet, "--amount", String(amount));
    const fundingHash = funding.stderr.match(/\/testnet\/tx\/([a-f0-9]{64})/)?.[1];
    console.log(JSON.stringify({ step: "funded smart wallet", ...await receipt(fundingHash, false) }));
  }
  await page.getByRole("button", { name: "Check wallet funding" }).click();
  await page.getByText(/is ready. Review the destination/).waitFor({ timeout: 25_000 });
  const reconnected = await signCount();
  await page.getByRole("button", { name: "Authorize transfer" }).click();
  await page.getByRole("link", { name: "Transfer receipt" }).waitFor({ timeout: 50_000 });
  assert((await signCount()) > reconnected);
  const hash = (await page.locator("#transfer").getAttribute("href")).split("/").at(-1);
  console.log(JSON.stringify({ step: "passkey-authorized transfer", wallet, trader, amountRaw: String(amount), ...await receipt(hash, true) }));
  assert.equal(await usdcBalance(trader), before + amount);
  if (process.env.KRYON_ONBOARD_SCREENSHOT) await page.screenshot({ path: process.env.KRYON_ONBOARD_SCREENSHOT, fullPage: true });
} catch (error) {
  if (page) console.error("Onboarding status:", await page.locator("#status").textContent({ timeout: 2000 }).catch(() => "unavailable"));
  throw error;
} finally {
  await browser.close();
}
