import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  Account, Address, Keypair, Networks, Operation, TransactionBuilder, nativeToScVal, xdr,
} from "@stellar/stellar-sdk";
import { useWalletStore } from "@/stores/wallet";
import { CONTRACTS } from "@/config";
import { verifySignedMessage } from "@/lib/market/signed-intent";
import { cancelSigningMessage } from "@/lib/market/signing-message";
import { walletSignMessage, walletSignSettlement, walletSignTx } from "./signer";
import { activateTestnetAccount } from "./activate";

const key = Keypair.random();
const owner = key.publicKey();
const other = Keypair.random();
function connect(signingKey = key) {
  useWalletStore.getState().connect({
    kind: "privy", address: owner,
    signHash: async (hex) => "0x" + signingKey.sign(Buffer.from(hex.slice(2), "hex")).toString("hex"),
  });
}
afterEach(() => useWalletStore.getState().disconnect());

test("embedded SEP-53 signatures verify against Kryon's matcher", async () => {
  connect();
  const message = cancelSigningMessage(owner, 9n);
  const signature = await walletSignMessage(message, owner);
  assert.ok(verifySignedMessage(owner, message, signature));
});

test("refuses mismatched, expired and disconnected wallet sessions", async () => {
  connect(other);
  await assert.rejects(walletSignMessage("test", owner), /doesn't match/);
  await assert.rejects(walletSignMessage("test", other.publicKey()), /Wallet changed/);
  useWalletStore.getState().disconnect();
  await assert.rejects(walletSignMessage("test", owner), /Wallet changed/);
});

test("embedded signature is attached to the original Testnet transaction", async () => {
  connect();
  const tx = new TransactionBuilder(new Account(owner, "1"), {
    networkPassphrase: Networks.TESTNET, fee: "100",
  }).addOperation(Operation.manageData({ name: "test", value: "offline" })).setTimeout(30).build();
  const signed = TransactionBuilder.fromXDR(await walletSignTx(tx.toXDR(), owner), Networks.TESTNET);
  assert.deepEqual(signed.hash(), tx.hash());
  assert.ok(key.verify(signed.hash(), signed.signatures[0].signature()));
  connect(other);
  await assert.rejects(walletSignTx(tx.toXDR(), other.publicKey()), /Wallet changed/);
});

test("only signs Soroban settlement entries for the displayed role and order", async () => {
  connect();
  const entry = new xdr.SorobanAuthorizationEntry({
    credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(new xdr.SorobanAddressCredentials({
      address: new Address(owner).toScAddress(), nonce: xdr.Int64.fromString("42"),
      signatureExpirationLedger: 100, signature: xdr.ScVal.scvVoid(),
    })),
    rootInvocation: new xdr.SorobanAuthorizedInvocation({
      function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(new xdr.InvokeContractArgs({
        contractAddress: new Address(CONTRACTS.orderGateway).toScAddress(),
        functionName: "settle_fill",
        args: [
          xdr.ScVal.scvSymbol("settle_fill"), xdr.ScVal.scvSymbol("maker"),
          xdr.ScVal.scvU32(1), xdr.ScVal.scvBool(true), nativeToScVal(20n, { type: "i128" }),
          nativeToScVal(100n, { type: "i128" }), xdr.ScVal.scvBool(false),
          nativeToScVal(123n, { type: "u64" }), nativeToScVal(2000000000n, { type: "u64" }),
        ],
      })),
      subInvocations: [],
    }),
  });
  const settlement = { authEntryXdr: entry.toXDR("base64"), isMaker: true, marketId: 1, fillPrice: "95", fillSize: "10" };
  const signed = xdr.SorobanAuthorizationEntry.fromXDR(await walletSignSettlement(settlement, owner), "base64");
  assert.equal(signed.credentials().address().signature().vec()?.length, 1);
  await assert.rejects(walletSignSettlement({ ...settlement, isMaker: false }, owner), /does not match/);
  await assert.rejects(walletSignSettlement({ ...settlement, fillPrice: "110" }, owner), /does not match/);
});

test("only requests Friendbot activation for missing accounts", async (t) => {
  let status = 200;
  const request = t.mock.method(globalThis, "fetch", async (url: string) =>
    new Response(null, { status: url.includes("friendbot") ? 200 : status }));
  await activateTestnetAccount(owner);
  status = 503;
  await assert.rejects(activateTestnetAccount(owner), /Unable to check/);
  assert.equal(request.mock.callCount(), 2);
  status = 404;
  await activateTestnetAccount(owner);
  assert.equal(request.mock.callCount(), 4);
  assert.equal(request.mock.calls[3].arguments[0], `https://friendbot.stellar.org/?addr=${owner}`);
});
