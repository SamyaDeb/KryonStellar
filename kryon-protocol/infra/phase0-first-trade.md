# Phase 0 testnet recovery and first trade

## Verified rehearsal

Phase 0 passed. Both testnet accounts deposited 0.8 test USDC. Two price-bounded limit orders opened a 1 XLM position at 0.1150 test USDC per XLM. Both reduce-only orders settled in the closing trade, the engine returned an empty position list for both accounts, and each account withdrew its full 0.8 test USDC. Horizon independently reported success for both settlements and withdrawals. The public trades endpoint lists both fills.

| Step | Testnet receipt | Ledger |
| --- | --- | ---: |
| Fund both wallets with 1 test USDC each | [Funding](https://stellar.expert/explorer/testnet/tx/36b8f1ac4db7005181e5b889e867f42db3a9b43aa2eaa38bb2218ccd79770268) | 6280075 |
| Deposit collateral | [Maker](https://stellar.expert/explorer/testnet/tx/69d02f56205eb4e8db139ae090b162bb032a834a2f58eca28c8c634e23385d92) · [Trader](https://stellar.expert/explorer/testnet/tx/86071730892a948530c90b14b864fb46db6e0eafb85573292f944745361ca615) | |
| Open the position | [Open](https://stellar.expert/explorer/testnet/tx/f9f62e7b4aeb2087c41c1bc5e545815eff7df6e1857083c5d584900d112c64bb) | 6280173 |
| Reduce-only close | [Close](https://stellar.expert/explorer/testnet/tx/fb63f5b1b9d785e8cec5625609d2bac8ff425c242e318f01490e393fb0e46c80) | 6280176 |
| Withdraw both deposits | [Maker](https://stellar.expert/explorer/testnet/tx/2a6abc218b729674c306c0c00c799a1f60c0d36cacba72ef01c4be61fa59e2e5) · [Trader](https://stellar.expert/explorer/testnet/tx/0da6759ec3832292fc36a423ae7df5c4802aee77cb5f715401bb4728c7892d6e) | 6284269 |

## Repairs applied

- The shipped web app uses the v4 oracle adapter `CDOAKTFECPGLX54H6ST3O3LT6476O27S67W26NYEOC7WDRY4GWCEZQZE`. The running keeper targeted an older adapter with a publisher the feeds rejected. The keeper fleet environment now points at v4 with the existing registered testnet publisher and matcher identities. Guarded XLM and USDC reads passed after restart and in the final preflight.
- The testnet WebSocket now routes to the local listener on port 8081 rather than the old keeper host. The public WebSocket acknowledged subscriptions to `orderbook:1` and `trades:1` after the repair.
- The configured Redis hostname failed DNS resolution, so order intake failed closed with HTTP 429. The testnet web app now uses an authenticated local fixed-window limiter on `127.0.0.1:8008`. Its counters are in memory and reset on service restart. The service is for the single testnet web host. The deployed app’s temporary diagnostic patch was restored before placing orders. [Backend implementation](a1flex/testnet-rate-limit.mjs) · [Systemd service](a1flex/kryon-testnet-rate-limit.service)
- The book is empty after the rehearsal because both pairs of orders filled. A fresh two-sided book check still requires resting maker quotes. The private fills API returned a provisional `dbfill…` identifier for the opening trade. Use the verified chain receipts above until the later receipt display work ships.

## Initial observation before recovery

On December 16, 2026 at about 5:39 p.m. IST, the public app reported ready with XLM-PERP active. The public book returned zero bid and ask levels, and the market trades endpoint returned zero rows. The configured testnet WebSocket host returned HTTP 502 on an upgrade request. Guarded reads on the documented v4 oracle returned `StaleOracle` for XLM and USDC. A diagnostic simulation put the stored XLM snapshot at September 7, 2026, 11:33:40 a.m. IST. Confirm the active web and keeper contract addresses with the operator because the deployment can override repository defaults.

Public activity on the documented publisher and matcher source accounts returned no transactions more recent than September 7. That is evidence about those addresses only. It does not identify the keeper runtime, rule out alternate signers or independently establish the matcher’s process state. A lack of recent settlements is expected when no executable orders are available.

## Operator checks

1. Confirm the active testnet oracle adapter, engine, vault, order gateway, publisher and matcher public addresses. Use the deployment configuration without exposing environment values that are secrets. Confirm the actual build revision and the testnet keeper host.
2. If the host uses the checked-in PM2 configuration, gather the status and recent redacted logs below. Check the first concrete error, the time of the most recent successful XLM and USDC publications, whether the matcher is scanning, and whether the WebSocket server listens on port 8081. If the local socket is healthy while the public host returns 502, verify the Cloudflare tunnel’s upstream host and reachability. Check the indexer and reconciler if orders or fills fail to appear.

   ```sh
   pm2 status
   pm2 logs kryon-testnet-oracle --lines 80 --nostream
   pm2 logs kryon-testnet-matcher --lines 80 --nostream
   pm2 logs kryon-testnet-ws --lines 60 --nostream
   pm2 logs kryon-testnet-reconciler --lines 60 --nostream
   ss -ltn 'sport = :8081'
   ```

3. Resolve the failure within the testnet services using the operator’s existing deployment workflow. Keep fresh-price and authorization checks intact. Rerun the read-only preflight from the workspace. With a confirmed oracle override, append its public `C…` address to the command. An empty book still needs a funded counterparty and real orders before the book check can pass.

   ```sh
   node kryon-protocol/infra/phase0-preflight.mjs
   ```

## Signed rehearsal

Use two distinct Freighter accounts on Stellar Testnet. Each needs test XLM for fees and reserve, a trustline for the configured testnet USDC issuer, and test USDC for collateral. Have both signers available, or have the team operate a funded testnet maker account. Keep signatures in the wallets. Public account addresses are sufficient for prechecking account and trustline readiness.

1. Verify fresh guarded XLM and USDC prices. Confirm the trading page says Stellar Testnet and that the matcher and market-data connections are healthy.
2. Deposit test USDC with both accounts. Check the credited vault balance for the trader and record the deposit hash. Choose a small amount and confirm the available margin and market minimum in the UI before signing.
3. Submit a small resting XLM-PERP limit with the maker, then a price-bounded opposite limit with the trader at the same price. Record both order IDs or nonces. Verify a successful settlement transaction on Stellar Testnet and confirm the position in the engine. An accepted order or a provisional DB fill is insufficient evidence.
4. Place an opposite maker limit and submit the trader’s bounded **reduce-only** limit at the matching price and size. Verify the close settlement transaction and that the trader’s position is flat. Cancel any remaining demo orders.
5. Withdraw unlocked test USDC through the vault. Verify transaction success and the resulting wallet and vault balances. Save the deposit, open, close and withdrawal hashes, their ledger numbers, the trader public address and the observation time. Keep private keys, seed phrases, SSH credentials and signer secrets out of evidence.

Phase 0 passes after the confirmed open, close and withdrawal on the current testnet. The preflight verifies observable prerequisites and still requires the signed rehearsal. [Public readiness](https://kryonprotocol.live/api/ready?network=testnet) · [Public book](https://kryonprotocol.live/api/markets/1/orderbook?network=testnet) · [PM2 testnet services](../../client/ecosystem.testnet.config.cjs) · [Cloudflare tunnel](a1flex/cloudflared-config.yml)
