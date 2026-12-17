import { createHash } from "node:crypto";
import { createReadStream, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { StrKey } from "@stellar/stellar-sdk";
import { PasskeyServer } from "passkey-kit/server";
import { checkTransaction } from "./onboarding-policy.mjs";
import { amountLabel, passphrase, rpcUrl } from "./onboarding-config.mjs";

const origin = process.env.PASSKEY_ORIGIN ?? "https://kryonprotocol.live";
const port = Number(process.env.PASSKEY_PORT ?? 9000);
const recipient = process.env.PASSKEY_RECIPIENT;
const stateFile = process.env.PASSKEY_STATE_FILE;
const invites = new Set(process.env.PASSKEY_INVITE_HASHES?.split(","));
if (!recipient || !StrKey.isValidEd25519PublicKey(recipient) || !stateFile ||
    !process.env.CHANNELS_API_KEY || ![...invites].every((id) => /^[a-f0-9]{64}$/.test(id ?? ""))) {
  throw new Error("Configure the testnet recipient, invite hashes, state file and Channels key");
}
const relay = new PasskeyServer({ rpcUrl, networkPassphrase: passphrase, relayer: {
  baseUrl: "https://channels.openzeppelin.com/testnet", apiKey: process.env.CHANNELS_API_KEY,
} });
let state;
try { state = JSON.parse(readFileSync(stateFile, "utf8")); }
catch (error) { if (error.code !== "ENOENT") throw error; state = {}; }
const running = new Set();
const assets = new Map([
  ["/onboarding", ["onboarding.html", "text/html; charset=utf-8"]],
  ["/onboarding/style.css", ["onboarding.css", "text/css; charset=utf-8"]],
  ["/onboarding/app.js", ["onboarding.bundle.js", "text/javascript; charset=utf-8"]],
  ["/onboarding/demo", ["demo.html", "text/html; charset=utf-8"]],
  ["/onboarding/demo.css", ["demo.css", "text/css; charset=utf-8"]],
].map(([path, [name, type]]) => [path, { body: readFileSync(new URL(name, import.meta.url)), type }]));
const demoVideo = new URL("kryon-demo-2026-12-17.mp4", import.meta.url);

function save() {
  writeFileSync(`${stateFile}.next`, JSON.stringify(state), { mode: 0o600 });
  renameSync(`${stateFile}.next`, stateFile);
}

function respond(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

function streamDemoVideo(req, res) {
  const file = statSync(demoVideo, { throwIfNoEntry: false });
  if (!file?.isFile()) return respond(res, 404, { error: "Demo video unavailable." });

  const headers = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600" };
  if (req.method === "HEAD") return res.writeHead(200, { ...headers, "Content-Length": file.size }).end();

  let start = 0;
  let end = file.size - 1;
  if (req.headers.range) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range?.[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), end);
    } else if (range?.[2]) {
      start = Math.max(0, file.size - Number(range[2]));
    }
    if (!range || (!range[1] && !range[2]) || start > end) {
      return res.writeHead(416, { "Content-Range": `bytes */${file.size}` }).end();
    }
    headers["Content-Range"] = `bytes ${start}-${end}/${file.size}`;
  }
  headers["Content-Length"] = end - start + 1;
  res.writeHead(req.headers.range ? 206 : 200, headers);
  const stream = createReadStream(demoVideo, { start, end });
  stream.on("error", () => res.destroy());
  res.on("close", () => stream.destroy());
  stream.pipe(res);
}

async function payload(req) {
  let size = 0;
  const parts = [];
  for await (const part of req) {
    size += part.length;
    if (size > 20_000) throw Error("Transaction request is too large.");
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

const server = createServer(async (req, res) => {
  const path = req.url?.split("?")[0];
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", `default-src 'self'; connect-src 'self' ${rpcUrl} https://horizon-testnet.stellar.org; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
  if (path === "/onboarding/kryon-demo-2026-12-17.mp4" && ["GET", "HEAD"].includes(req.method)) {
    return streamDemoVideo(req, res);
  }
  if (req.method === "GET" && (path === "/onboarding/" || path === "/onboarding/demo/")) {
    res.writeHead(308, { Location: path.slice(0, -1) }).end();
    return;
  }
  const asset = req.method === "GET" && assets.get(path);
  if (asset) {
    res.writeHead(200, { "Content-Type": asset.type, "Cache-Control": "no-store" });
    res.end(asset.body);
    return;
  }
  if (path !== "/onboarding/session" || !["GET", "POST"].includes(req.method)) return respond(res, 404, { error: "Not found." });
  if (req.method === "POST" && req.headers.origin !== origin) return respond(res, 403, { error: "Use the Kryon onboarding page." });
  const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? "")?.[1];
  const id = token && createHash("sha256").update(token).digest("hex");
  if (!id || !invites.has(id)) return respond(res, 401, { error: "Open your testnet invitation link." });
  const session = state[id] ??= { attempts: { deploy: 0, transfer: 0 } };
  if (req.method === "GET") return respond(res, 200, { recipient, amountLabel, wallet: session.wallet, deploy: session.deploy, transfer: session.transfer });
  if (running.has(id)) return respond(res, 409, { error: "A transaction is pending. Check its status before retrying." });
  running.add(id);
  try {
    const { action, envelope } = await payload(req);
    if (!["deploy", "transfer"].includes(action) || typeof envelope !== "string") throw Error("Choose a supported onboarding action.");
    if (session[action]) return respond(res, 200, session[action]);
    const wallet = checkTransaction(envelope, action, session, recipient);
    if (session.attempts[action] >= 3) return respond(res, 409, { error: "The invite has reached its try limit. Ask Kryon to check the transaction." });
    session.attempts[action]++;
    save();
    const result = await relay.send(envelope);
    if (!result.success) {
      console.error(`Channels ${action} failed: ${result.error.code}`);
      return respond(res, 502, { error: "Channels could not confirm the transaction. Check the wallet before retrying." });
    }
    const receipt = { hash: result.hash, wallet };
    session.wallet = wallet;
    session[action] = receipt;
    save();
    return respond(res, 200, receipt);
  } catch (error) {
    return respond(res, 400, { error: error.message });
  } finally {
    running.delete(id);
  }
});
server.requestTimeout = 30_000;
server.headersTimeout = 8_000;
server.listen(port, "127.0.0.1");
