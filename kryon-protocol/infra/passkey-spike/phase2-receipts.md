# Phase 2 live testnet rehearsal

The invitation-only [onboarding pilot](https://kryonprotocol.live/onboarding) runs on the app’s HTTPS origin. An automated Chromium session used a virtual WebAuthn authenticator. It deployed a Passkey Kit wallet, reloaded the page, and reconnected to the same contract using a fresh assertion. The passkey authorized a transfer of **0.10 test USDC** to the Phase 0 trader. The trader deposited exactly that amount, opened a 1 XLM long at **0.1128 test USDC per XLM**, closed it with reduce-only orders at the same price, and withdrew 0.10 test USDC. Both accounts were flat after the close. The trader's wallet ended at 1.35 test USDC, up from 1.25 before the passkey transfer.

## Testnet receipts

| Action | Receipt | Ledger |
| --- | --- | ---: |
| Wallet deployment on the live origin | [Deploy](https://stellar.expert/explorer/testnet/tx/85a3c283ef08801acf584fc3b527898b7c50667c7d0f439c3053dab857ae3634) | 6286779 |
| Fund smart wallet from rehearsal maker | [Fund](https://stellar.expert/explorer/testnet/tx/7de99bd8e57dabc5e6a5f6699a050fe57cc6edd4eeec4ddbadfca8bc2b97bbd8) | 6286782 |
| Passkey authorizes transfer to Phase 0 trader | [Transfer](https://stellar.expert/explorer/testnet/tx/92f10335ab86a7b8f3c90dfc2b0022635e8baf677f71e3a0bde52a0b684ae898) | 6286810 |
| Trader deposits the received amount | [Deposit](https://stellar.expert/explorer/testnet/tx/6a17351f9258e2934517cf01da9bb470f83a88a175525ed7df32d9ed2799b54a) | 6286814 |
| Open 1 XLM-PERP | [Opening fill](https://stellar.expert/explorer/testnet/tx/657d9aee0d399f01e0f3afa240a0a5f5f67e9ff71ccdc7a1abddc26d908148c4) | 6286817 |
| Reduce-only close | [Closing fill](https://stellar.expert/explorer/testnet/tx/f24ceef385dcb00be260f263c18aac2f7890fa71fd1248997191a28b44e0cf27) | 6286820 |
| Trader withdraws 0.10 test USDC | [Withdrawal](https://stellar.expert/explorer/testnet/tx/178766f7e0813289abbb1d9fa0dc8d15eafc01a403dc2b5e6b17812f8c142fba) | 6286826 |

- **Smart wallet:** `CCFEPK34C27JPYPRYCPC2KDLNUNVBNKLTCJPYZTVFAEAXPD5IG5AWQZN`
- **Trading account:** `GAJTYWUOSX4MKJZRSJ4VJHARAWWH6BHYH6OJU3UVY5NTYOFCZ232XUFE`
- Stellar Channels sponsored the deploy and the passkey-authorized transfer. Both were verified as fee-bump transactions. The deposit and trade orders were signed by the existing rehearsal identities via CLI. No contract changes were needed.
- An earlier virtual test wallet received [0.10 test USDC](https://stellar.expert/explorer/testnet/tx/02df580064080c8ccbcd347e0503c5050fa4b7de9dd54f5dd5e5e45e8cf0d4be) before the relay policy rejected its V2 authorization format. That wallet's virtual authenticator was discarded. The deployed policy now requires address-bound V2 authorization for the approved transfer.

## Physical device check

Passed on December 17, 2026 IST. The user completed the passkey flow on their device. Horizon confirmed that the sponsored transfer debited exactly 0.10 test USDC from `CCIBNUWC7XPWPLTL3ZJKWAKPEDCANEJNI4XSKOWYAK6UNKLPYWEPUOM5` and credited the existing Phase 0 trader. The trader deposited that amount and opened a 1 XLM-PERP long at 0.1169 test USDC per XLM. Both sides closed at the same price with reduce-only orders, and both wallets withdrew their full 0.10 test USDC vault deposits. The engine confirmed both positions were flat. The trader’s wallet balance was 1.45 test USDC after withdrawal, up from 1.35 before the device transfer.

| Action | Receipt | Ledger |
| --- | --- | ---: |
| Device wallet deployment | [Deploy](https://stellar.expert/explorer/testnet/tx/0cf0033f895d2f9fbb4dadde9afd887bc5b89535e2a5ea0acf42d81534666192) | 6292711 |
| Fund the device wallet | [Fund](https://stellar.expert/explorer/testnet/tx/4cb66fdc37c8123f431cdd55a74f2f017d425e46c4aa18b37a645c0043f3dfc1) | 6292723 |
| Device passkey authorizes 0.10 test USDC | [Transfer](https://stellar.expert/explorer/testnet/tx/48cdb58202c44c4c35c3ffaf06a272a8e8412b3605efaca36fe73c84072f975a) | 6292749 |
| Deposit the received amount | [Deposit](https://stellar.expert/explorer/testnet/tx/7e82056059baedb5489091b09d7b75f5eeb4d9531ce8c8c0bb9f51361522fffa) | 6292758 |
| Open 1 XLM-PERP | [Opening fill](https://stellar.expert/explorer/testnet/tx/0c7dd25175b137fa8e45812e007a16089bf40d0d55249d4c3f475cd03f8ed410) | 6292761 |
| Reduce-only close | [Closing fill](https://stellar.expert/explorer/testnet/tx/ea0321fb12e139abe52524e7754ecf773fc24b524762ad5ea236758062a6d4ab) | 6292764 |
| Withdraw the trader’s collateral | [Withdrawal](https://stellar.expert/explorer/testnet/tx/9c20b5cafe5002faa87b3a09d853c68197441e8a1abf2218557dba759b0fefec) | 6292768 |

## Pilot operation

The [service](kryon-passkey-onboarding.service) binds localhost port 9000 and the Cloudflare ingress routes only `/onboarding` and its subpaths on the canonical hostname. This keeps Stellar SDK 16.4.1 isolated from the trading client’s SDK 15. Use `npm ci` and `npm run build:onboarding` to produce the browser bundle. Deploy the bundle, HTML, CSS and server modules together. Store the Channels key and hashed invitations in the root-owned service environment. The service records receipts in its systemd state directory. It only sponsors canonical wallet deployments and one fixed 0.10 test USDC transfer per invite to the configured recipient. There is no automatic faucet in this pilot.

For automated testing, run `verify-onboarding.mjs` with a fresh private invitation and the Phase 0 Stellar CLI config. An optional virtual-authenticator recovery file contains test credentials and must stay outside the repository with owner-only permissions.

## Public demo and Reflector observation

The [wallet-free demo](https://kryonprotocol.live/onboarding/demo) shows the physical-device receipts. It serves static HTML and CSS at the passkey pilot’s existing ingress path and does not read private invitation state. Include `demo.html` and `demo.css` when deploying the pilot service.

On December 17, 2026, the deployed testnet keeper completed a read-only `scripts/oracle-keeper.ts --dry-run` at **06:48:17 UTC (12:18:17 IST)**. It compared a three-exchange XLM median of **$0.1168** with **$0.1171** from the configured [Reflector testnet feed](https://stellar.expert/explorer/testnet/contract/CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63), with **22 bps** divergence against the **300 bps** limit. The configured maximum round age was 600 seconds. The dry run reported `PUBLISH`, meaning the check would have allowed publication. No transaction was submitted. The prices printed in the logs are rounded. This check was captured after the physical-device trade and is separate from its settlement receipts.
