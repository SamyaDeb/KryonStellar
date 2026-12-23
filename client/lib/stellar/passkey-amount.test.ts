import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { useWalletStore } from "@/stores/wallet";
import { parseUsdc, formatUsdc } from "./passkey-amount";

afterEach(() => useWalletStore.setState(useWalletStore.getInitialState()));

test("passkey transfers keep all seven decimal places and reject invalid amounts", () => {
  for (const amount of [1n, 1000000n, 10000000n, 123456789012345678n, 9223372036854775807n]) {
    assert.equal(parseUsdc(formatUsdc(amount)), amount);
  }
  for (const value of ["", "-5", ".00000001", "0.10000001", "1e3", "922337203685.4775808"]) {
    assert.equal(parseUsdc(value), 0n);
  }
});

test("a native wallet is independent of the active order signer", () => {
  const state = useWalletStore.getState;
  const wallet = { address: "C-wallet", disconnect() {}, transfer: async () => "hash" };
  state().setPasskey(wallet);
  assert.equal(state().address, null);
  assert.equal(state().connected, false);
  state().connect({ kind: "freighter", address: "G-trader" });
  assert.equal(state().passkey, wallet);
  assert.equal(state().address, "G-trader");
  state().disconnect();
  assert.equal(state().passkey, wallet);
  state().setPasskey(null);
  assert.equal(state().passkey, null);
});
