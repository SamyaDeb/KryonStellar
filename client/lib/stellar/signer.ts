"use client";

import { Buffer } from "buffer";
import {
  Address, Keypair, TransactionBuilder, authorizeEntry, hash, scValToNative, xdr,
} from "@stellar/stellar-sdk";
import { CONTRACTS, NETWORK } from "@/config";
import { useWalletStore } from "@/stores/wallet";
import {
  freighterSignAuthEntry, freighterSignMessage, freighterSignTx,
  isOnExpectedNetwork as freighterOnNetwork,
} from "./freighter";

export type StellarSigner =
  | { kind: "freighter"; address: string }
  | { kind: "privy"; address: string; signHash: (digest: `0x${string}`) => Promise<string> };

function activeSigner(owner: string) {
  const { signer } = useWalletStore.getState();
  if (!signer || signer.address !== owner) throw new Error("Wallet changed. Please try again.");
  return signer;
}

export async function isOnExpectedNetwork() {
  const { signer } = useWalletStore.getState();
  return signer?.kind === "privy" || (!!signer && await freighterOnNetwork());
}

// Privy signs the 32-byte digest directly. Verify the returned bytes against
// the selected G-address before attaching them to an order or transaction.
async function signDigest(signer: Extract<StellarSigner, { kind: "privy" }>, digest: Buffer) {
  const result = await signer.signHash(`0x${digest.toString("hex")}`);
  if (activeSigner(signer.address) !== signer) throw new Error("Wallet session changed.");
  if (!/^0x[0-9a-f]{128}$/i.test(result)) throw new Error("Invalid wallet signature.");
  const bytes = Buffer.from(result.slice(2), "hex");
  if (!Keypair.fromPublicKey(signer.address).verify(digest, bytes)) {
    throw new Error("Signature doesn't match the active Stellar wallet.");
  }
  return bytes;
}

export async function walletSignMessage(message: string, owner: string) {
  const signer = activeSigner(owner);
  if (signer.kind === "freighter") return freighterSignMessage(message, owner);
  // SEP-53, matched by the order gateway and lib/market/signed-intent.ts.
  const digest = hash(Buffer.from("Stellar Signed Message:\n" + message, "utf8"));
  return (await signDigest(signer, digest)).toString("base64");
}

export async function walletSignTx(envelope: string, owner: string) {
  const signer = activeSigner(owner);
  const tx = TransactionBuilder.fromXDR(envelope, NETWORK.passphrase);
  if (!("source" in tx) || tx.source !== owner) throw new Error("Unexpected transaction source.");
  if (signer.kind === "freighter") return freighterSignTx(envelope, owner);
  tx.addSignature(owner, (await signDigest(signer, tx.hash())).toString("base64"));
  return tx.toXDR();
}

type Settlement = {
  authEntryXdr: string; isMaker: boolean; marketId: number; fillPrice: string; fillSize: string;
};

export function readSettlement(settlement: Settlement, owner: string) {
  const entry = xdr.SorobanAuthorizationEntry.fromXDR(settlement.authEntryXdr, "base64");
  const credentials = entry.credentials().address();
  const root = entry.rootInvocation();
  const call = root.function().contractFn();
  // The entry is supplied by a server. Only authorize the displayed Kryon fill.
  if (Address.fromScAddress(credentials.address()).toString() !== owner ||
      Address.fromScAddress(call.contractAddress()).toString() !== CONTRACTS.orderGateway ||
      call.functionName().toString() !== "settle_fill" || call.args().length !== 9 ||
      root.subInvocations().length !== 0) {
    throw new Error("Unexpected settlement authorization.");
  }
  // order-gateway::require_order_auth signs the order terms, even for partial fills.
  const [action, role, market, long, size, limit, reduceOnly, nonce, expiry] =
    call.args().map((arg) => scValToNative(arg));
  if (action !== "settle_fill" || role !== (settlement.isMaker ? "maker" : "taker") ||
      market !== settlement.marketId || typeof long !== "boolean" || typeof reduceOnly !== "boolean" ||
      typeof size !== "bigint" || typeof limit !== "bigint" || typeof nonce !== "bigint" ||
      typeof expiry !== "bigint" || size < BigInt(settlement.fillSize) ||
      (long ? limit < BigInt(settlement.fillPrice) : limit > BigInt(settlement.fillPrice))) {
    throw new Error("Settlement does not match the order terms.");
  }
  return { entry, long, size, limit, reduceOnly, expiry };
}

export async function walletSignSettlement(settlement: Settlement, owner: string) {
  const signer = activeSigner(owner);
  const { entry } = readSettlement(settlement, owner);
  const credentials = entry.credentials().address();
  if (signer.kind === "freighter") return freighterSignAuthEntry(settlement.authEntryXdr, owner);
  const signed = await authorizeEntry(entry, async (preimage) =>
    signDigest(signer, hash(preimage.toXDR())), credentials.signatureExpirationLedger(), NETWORK.passphrase);
  return signed.toXDR("base64");
}
