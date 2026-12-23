// Loopback-only backend for the testnet web tier's fixed-window limiter.
// Implements only the INCR/PEXPIRE pair used by client/lib/rate-limit.ts.
import { timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const secret = process.env.KRYON_RATE_LIMIT_TOKEN ?? "";
if (!/^[0-9a-f]{64}$/.test(secret)) throw new Error("Expected a 32-byte hex token");
const expectedAuth = Buffer.from(`Bearer ${secret}`);
const port = Number(process.env.KRYON_RATE_LIMIT_PORT ?? 8008);
const capacity = 20_000;
const counters = new Map();

function sweep(now) {
  for (const [key, entry] of counters) if (entry.expiry <= now) counters.delete(key);
}
setInterval(() => sweep(Date.now()), 10_000).unref();

function respond(res, status, body) {
  if (process.env.KRYON_RATE_LIMIT_DEBUG === "1") console.log("Pipeline response", status);
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/pipeline") return respond(res, 404, { error: "not found" });
  const supplied = Buffer.from(req.headers.authorization ?? "");
  if (supplied.length !== expectedAuth.length || !timingSafeEqual(supplied, expectedAuth)) {
    return respond(res, 401, { error: "unauthorized" });
  }
  try {
    let length = 0;
    const chunks = [];
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 2_048) return respond(res, 413, { error: "request too large" });
      chunks.push(chunk);
    }
    const batch = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!Array.isArray(batch) || batch.length !== 2 || !batch.every(Array.isArray)) {
      return respond(res, 400, { error: "invalid pipeline" });
    }
    const [increment, expire] = batch;
    const key = increment[1];
    if (increment.length !== 2 || increment[0] !== "INCR" || typeof key !== "string" ||
        !/^rl:[^\u0000-\u001f\u007f]{1,300}:\d+$/.test(key) || expire.length !== 3 ||
        expire[0] !== "PEXPIRE" || expire[1] !== key || ![65_000, "65000"].includes(expire[2])) {
      console.warn("Rejected unsupported rate-limit pipeline", {
        increment: increment[0] === "INCR", expires: expire[0] === "PEXPIRE",
        ttlType: typeof expire[2], expectedTtl: Number(expire[2]) === 65_000,
      });
      return respond(res, 400, { error: "invalid pipeline" });
    }
    const now = Date.now();
    const existing = counters.get(key);
    if (!existing && counters.size >= capacity) sweep(now);
    if (!existing && counters.size >= capacity) return respond(res, 503, { error: "capacity exceeded" });
    const count = (existing && existing.expiry > now ? existing.count : 0) + 1;
    counters.set(key, { count, expiry: now + 65_000 });
    return respond(res, 200, [{ result: count }, { result: 1 }]);
  } catch {
    if (!res.headersSent && !res.destroyed) respond(res, 400, { error: "invalid request" });
  }
});
server.requestTimeout = 5_000;
server.headersTimeout = 5_000;
server.listen(port, "127.0.0.1");
