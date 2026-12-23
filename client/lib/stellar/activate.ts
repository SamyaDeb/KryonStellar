import { Networks, StrKey } from "@stellar/stellar-sdk";
import { NETWORK } from "@/config";

// Friendbot only funds public Stellar testnet accounts. A Horizon outage
// must never be interpreted as a missing account.
export async function activateTestnetAccount(address: string) {
  if (NETWORK.passphrase !== Networks.TESTNET || !StrKey.isValidEd25519PublicKey(address)) {
    throw new Error("Automatic activation requires a Stellar Testnet account.");
  }
  const lookup = () => fetch(`${NETWORK.horizonUrl}/accounts/${address}`, {
    cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const res = await lookup();
  if (res.ok) return;
  if (res.status !== 404) throw new Error("Unable to check Stellar account.");
  const funded = await fetch(`https://friendbot.stellar.org/?addr=${address}`, {
    cache: "no-store", signal: AbortSignal.timeout(25000),
  });
  if (!funded.ok && !(await lookup()).ok) throw new Error("Unable to activate Stellar account.");
}
