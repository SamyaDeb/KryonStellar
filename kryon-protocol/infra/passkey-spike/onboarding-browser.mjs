import { Address, Contract, nativeToScVal, rpc, scValToNative, TransactionBuilder, Account } from "@stellar/stellar-sdk";
import { PasskeyKit, SACClient } from "passkey-kit";
import { IndexedDBStorage } from "passkey-kit/storage";
import { amount, amountLabel, horizonUrl, issuer, passphrase, rpcUrl, usdc, walletWasmHash } from "./onboarding-config.mjs";

const storage = new IndexedDBStorage();
const network = { rpcUrl, networkPassphrase: passphrase };
const kit = new PasskeyKit({ ...network, walletWasmHash, storage, requireUserVerification: true });
const view = Object.fromEntries(["wallet", "recipient", "amount", "create", "reconnect", "balance", "send", "deployment", "transfer", "status"]
  .map((id) => [id, document.getElementById(id)]));
const invite = new URLSearchParams(location.hash.slice(1)).get("invite");
if (invite) {
  sessionStorage.setItem("kryon-onboard-invite", invite);
  history.replaceState(null, "", location.pathname);
}
const token = sessionStorage.getItem("kryon-onboard-invite");
let session;
let connected = false;
let funded = false;

function render() {
  view.create.disabled = !session || Boolean(session.wallet);
  view.reconnect.disabled = !session?.wallet;
  view.balance.disabled = !connected || Boolean(session.transfer);
  view.send.disabled = !connected || !funded || Boolean(session.transfer);
  if (!session) return;
  view.wallet.textContent = session.wallet ?? "Create a wallet to get its address.";
  view.recipient.textContent = session.recipient;
  view.amount.textContent = `Transfer amount: ${session.amountLabel}`;
  for (const [id, receipt] of [["deployment", session.deploy], ["transfer", session.transfer]]) {
    if (/^[a-f0-9]{64}$/.test(receipt?.hash ?? "")) {
      view[id].href = `https://stellar.expert/explorer/testnet/tx/${receipt.hash}`;
      view[id].hidden = false;
    }
  }
}

async function api(body) {
  const res = await fetch("/onboarding/session", { method: body ? "POST" : "GET", cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, ...(body && { "Content-Type": "application/json" }) },
    ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(60_000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function walletBalance() {
  const tx = new TransactionBuilder(new Account(session.recipient, "0"), { fee: "100", networkPassphrase: passphrase })
    .addOperation(new Contract(usdc).call("balance", nativeToScVal(session.wallet, { type: "address" })))
    .setTimeout(15).build();
  const sim = await new rpc.Server(rpcUrl).simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error("Could not check the smart-wallet balance. Try again shortly.");
  return scValToNative(sim.result.retval);
}

function step(button, label, action) {
  view[button].addEventListener("click", async () => {
    for (const item of document.querySelectorAll("button")) item.disabled = true;
    view.status.textContent = label;
    try { view.status.textContent = await action(); }
    catch (error) { view.status.textContent = error.name === "NotAllowedError" ? "The device prompt was canceled. Select the action to try again." : error.message; }
    finally { render(); }
  });
}

step("create", "Approve the passkey prompt on your device…", async () => {
  const created = await kit.createWallet("Kryon Testnet", "Kryon funding wallet");
  const receipt = await api({ action: "deploy", envelope: created.signedTx });
  if (receipt.wallet !== created.contractId) throw new Error("The deployment receipt has the wrong wallet.");
  await kit.confirmWalletCreation(created, receipt.hash);
  session = await api();
  localStorage.setItem(`kryon-passkey:${session.wallet}`, created.keyIdBase64);
  return "Wallet deployed. Reload this page, then reconnect to verify it opens again.";
});

step("reconnect", "Approve the sign-in prompt on your device…", async () => {
  const keyId = localStorage.getItem(`kryon-passkey:${session.wallet}`);
  if (!keyId) throw new Error("Open this invite in the browser where you created the passkey.");
  const result = await kit.connectWallet({ keyId });
  if (result.contractId !== session.wallet) throw new Error("The passkey opened a different wallet.");
  connected = true;
  return session.transfer ? "Passkey reconnected. Your transfer receipt is ready." : "Passkey reconnected. Check your wallet funding before you transfer.";
});

step("balance", "Checking the testnet wallet balance…", async () => {
  funded = (await walletBalance()) >= amount;
  return funded ? `${amountLabel} is ready. Review the destination, then authorize the transfer.` : "Test funds have not arrived. Send Kryon the wallet address and check again once it is funded.";
});

step("send", "Checking the destination and opening the passkey prompt…", async () => {
  const response = await fetch(`${horizonUrl}/accounts/${Address.fromString(session.recipient).toString()}`, { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error("Could not confirm the trading account’s testnet trustline.");
  const account = await response.json();
  if (!account.balances?.some((line) => line.asset_code === "USDC" && line.asset_issuer === issuer && line.is_authorized)) {
    throw new Error("The destination needs an authorized Stellar Testnet USDC trustline.");
  }
  const client = new SACClient(network).getSACClient(usdc);
  const tx = await client.transfer({ from: session.wallet, to: session.recipient, amount });
  await kit.sign(tx);
  const receipt = await api({ action: "transfer", envelope: tx.toXDR() });
  const confirmed = await new rpc.Server(rpcUrl).getTransaction(receipt.hash);
  if (confirmed.status !== "SUCCESS") throw new Error("The transfer could not yet be verified on Stellar Testnet.");
  session = await api();
  return `${amountLabel} arrived in the trading account. Open the receipt to verify it on Stellar Testnet.`;
});

if (token) {
  try {
    session = await api();
    view.status.textContent = session.transfer ? "The transfer is recorded. Open its receipt to verify it." : session.wallet
      ? "Reconnect with the passkey you created in this browser." : "Create a wallet to start funding your testnet trading account.";
  } catch (error) { view.status.textContent = error.message; }
} else view.status.textContent = "Open your private Kryon testnet invitation to begin.";
render();
