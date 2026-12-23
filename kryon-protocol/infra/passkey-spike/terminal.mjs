// This module is bundled with the pilot's SDK 16. The trading app uses SDK 15.
// Only strings and amounts cross the boundary, never SDK objects or keys.
import {
  Keypair, Networks, Operation, StrKey, TransactionBuilder,
} from "@stellar/stellar-sdk";
import { MercuryIndexer, PasskeyKit, SACClient, SignerKey } from "passkey-kit";
import { IndexedDBStorage } from "passkey-kit/storage";
import { walletWasmHash } from "./onboarding-config.mjs";

// Use a disposable browser-local account solely for testnet transaction fees.
// The passkey controls the contract. The fee account cannot sign for it.
let feeSource;
async function feeAccount() {
  if (feeSource) return feeSource;
  const key = Keypair.random();
  const res = await fetch(`https://friendbot.stellar.org/?addr=${key.publicKey()}`, {
    cache: "no-store", signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error("Friendbot unavailable");
  feeSource = key;
  return key;
}

async function submit(kit, envelope, source, onSent) {
  const networkPassphrase = Networks.TESTNET;
  const carrier = TransactionBuilder.fromXDR(envelope, networkPassphrase);
  const [op] = carrier.operations;
  if (carrier.operations.length !== 1 || op.type !== "invokeHostFunction" || op.auth?.length !== 1) {
    throw new Error("Invalid passkey transaction");
  }
  const account = await kit.rpc.getAccount(source.publicKey());
  const tx = new TransactionBuilder(account, { networkPassphrase, fee: "1000" })
    .addOperation(Operation.invokeHostFunction({ func: op.func, auth: op.auth }))
    .setTimeout(60).build();
  const prepared = await kit.rpc.prepareTransaction(tx);
  prepared.sign(source);
  const result = await kit.rpc.sendTransaction(prepared);
  if (result.status !== "PENDING" && result.status !== "DUPLICATE") {
    throw new Error("Stellar rejected the transaction");
  }
  onSent?.(result.hash);
  const receipt = await kit.rpc.pollTransaction(result.hash, { attempts: 30 });
  if (receipt.status !== "SUCCESS") throw new Error("Stellar could not confirm the transaction");
  return result.hash;
}

let pending;
export async function openPasskeyWallet(network, create, progress) {
  if (network.passphrase !== Networks.TESTNET) throw new Error("Stellar Testnet required");
  const options = { rpcUrl: network.rpcUrl, networkPassphrase: network.passphrase };
  const kit = new PasskeyKit({
    ...options, horizonUrl: network.horizonUrl, walletWasmHash,
    storage: new IndexedDBStorage(), requireUserVerification: true,
  });
  const indexer = MercuryIndexer.forNetwork({ rpc: kit.rpc }, network.passphrase);
  let keyId;
  if (create) {
    if (!pending) {
      progress("Approve the new passkey and confirm it on your device.");
      const created = await kit.createWallet("Kryon", "Stellar wallet", {
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
      });
      pending = { created };
    }
    const attempt = pending;
    progress("Deploying your wallet on Stellar Testnet…");
    if (!attempt.hash) {
      await submit(kit, attempt.created.signedTx, await feeAccount(), (hash) => { attempt.hash = hash; });
    }
    await kit.confirmWalletCreation(attempt.created, attempt.hash);
    keyId = attempt.created.keyIdBase64;
    pending = undefined;
    progress("Wallet created. Confirm your passkey to log in.");
  }
  const { contractId } = await kit.connectWallet({
    keyId,
    getWalletCandidates: (id) => indexer.findWallets(SignerKey.Secp256r1(id)),
  });
  return {
    address: contractId,
    disconnect: () => kit.disconnect(),
    async transfer(asset, recipient, amount) {
      if (kit.contractId !== contractId || !StrKey.isValidEd25519PublicKey(recipient) || amount <= 0n) {
        throw new Error("Invalid transfer");
      }
      const source = await feeAccount();
      const token = new SACClient(options).getSACClient(asset);
      const tx = await token.transfer({ from: contractId, to: recipient, amount });
      await kit.sign(tx);
      if (kit.contractId !== contractId) throw new Error("Wallet disconnected");
      return submit(kit, tx.toXDR(), source);
    },
  };
}
