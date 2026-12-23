// Stellar USDC uses seven decimal places. Never round a transfer up.
const scale = 10_000_000n;

export function parseUsdc(text: string): bigint {
  if (!/^\d{1,12}(\.\d{0,7})?$/.test(text)) return 0n;
  const [units, fraction = ""] = text.split(".");
  const amount = BigInt(units) * scale + BigInt(fraction.padEnd(7, "0"));
  return amount <= 9223372036854775807n ? amount : 0n;
}

export function formatUsdc(amount: bigint): string {
  const fraction = (amount % scale).toString().padStart(7, "0").replace(/0+$/, "");
  return String(amount / scale) + (fraction ? "." + fraction : "");
}
