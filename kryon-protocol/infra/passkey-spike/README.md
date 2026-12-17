# Phase 1 testnet passkey spike

This package exercises Passkey Kit against live Stellar Testnet. It keeps Stellar SDK 16 in its own dependency tree so the trading client continues using SDK 15. The runner uses Chrome’s virtual WebAuthn authenticator on a loopback origin. This tests WebAuthn and Soroban authorization without a hardware prompt. The Phase 2 app must create a new credential on its deployed HTTPS origin and be tested with a real device.

## Live testnet pilot

The [passkey pilot](https://kryonprotocol.live/onboarding) runs as a same-origin sidecar. The [public demo](https://kryonprotocol.live/onboarding/demo) is available without an invite, and the [rehearsal receipts](phase2-receipts.md) document the funded trade and Reflector check.

Install dependencies with `npm ci` and build the browser bundle with `npm run build:onboarding` before running `node onboarding-server.mjs`. Configure `PASSKEY_ORIGIN`, `PASSKEY_PORT`, the `PASSKEY_RECIPIENT` testnet account, `PASSKEY_INVITE_HASHES`, `PASSKEY_STATE_FILE`, and `CHANNELS_API_KEY` in the service environment. The systemd example reads `/etc/kryon-passkey-onboarding.env`. Serve `/onboarding` and its subpaths through the canonical HTTPS origin. To enable playback on a replica, place `kryon-demo-2026-12-17.mp4` alongside the server script using the [published video](https://kryonprotocol.live/onboarding/kryon-demo-2026-12-17.mp4).

## Run the smoke test

Use Node 22 or later, Google Chrome, and Stellar CLI. Supply a CLI config directory containing `phase0-maker` with at least 0.25 test USDC and `phase0-trader` with an authorized testnet USDC trustline. The test transfers 0.25 test USDC from maker to the passkey wallet, then from that wallet to trader.

```sh
npm ci
KRYON_PHASE0_KEYS_DIR=/path/to/disposable/testnet/stellar-cli-config npm run verify
```

Set `CHANNELS_API_KEY` in the runner environment to reuse a hosted testnet Channels key. With that variable unset, the runner requests a key from the documented testnet generator. It keeps the key server-side for that run. The loopback server serves the browser module and has no transaction submission endpoint. [Passkey Kit](https://github.com/stellar/passkey-kit) · [Stellar Channels](https://github.com/stellar/ecosystem-resources/blob/main/openzeppelin/relayer.md#hosted-channels-service-launchtube-style)

The runner checks ledger decoding before funding the new wallet. SDK 16.3.1 could deploy and reconnect but failed to decode the latest testnet ledger when signing. The spike pins SDK 16.4.1, which passed the ledger-decoding probe and satisfies the kit’s peer requirement.

## Verified testnet receipts

Successful smart wallet `CAUKDEPCT67Z4YPLC3T3KMNJBDESE7DAVFIWG7CQJDNPJ2SUQECZBXH2`. After a full page reload, Passkey Kit reconnected to the same contract with one stored credential and a fresh WebAuthn assertion. A second assertion authorized the 0.25 test USDC transfer to the Phase 0 trader `GAJTYWUOSX4MKJZRSJ4VJHARAWWH6BHYH6OJU3UVY5NTYOFCZ232XUFE`. The recipient's issuer-specific trustline increased from 1.00 to 1.25 test USDC.

| On-chain action | Ledger | Receipt |
| --- | ---: | --- |
| Deploy the passkey wallet, sponsored by Stellar Channels | 6284388 | [Wallet deployment](https://stellar.expert/explorer/testnet/tx/f8b90fc914e954e2db361c2e579e3a0fe517b9e7d5c7005bd2aab9b5c7a58471) |
| Transfer 0.25 test USDC from Phase 0 maker to the smart wallet | 6284391 | [Wallet funding](https://stellar.expert/explorer/testnet/tx/17c57eb6c3e46b01260c4b5baa5393ef2386857d7ea4e993003f02f7ab6241a4) |
| Passkey-authorized transfer of 0.25 test USDC to Phase 0 trader, sponsored by Stellar Channels | 6284393 | [Transfer to trader](https://stellar.expert/explorer/testnet/tx/65bb2545e2414ff9ef170919f44d94ed2f91ec5755caf50d504be9a2abd8a30a) |

All three transactions returned `SUCCESS` from Stellar Testnet RPC. Both sponsored transactions were confirmed as fee-bump envelopes. The earlier SDK 16.3.1 compatibility attempt left 0.25 test USDC in a separate disposable smart wallet. Its virtual authenticator was discarded at browser exit. [Earlier funding receipt](https://stellar.expert/explorer/testnet/tx/4691712fd9de106f6bad74b4231b9e426950eeb511cdde13ab0d22351a0f9550)
