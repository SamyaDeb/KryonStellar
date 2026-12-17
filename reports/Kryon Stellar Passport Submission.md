# Kryon · Build Your Bridge

Choose **Build your Bridge** in Stellar Passport. Kryon fits its **DeFi & Savings** theme. Passport lists Passkey Kit / Smart Wallets and Reflector under the ecosystem-tool bonus. Kryon integrates both. Reflector was already in the protocol and received a new verified demonstration during the event. [Official event form and rules](https://demo.stellarpassport.xyz/api/hackathons/build-your-bridge-hackathon)

| Passport field | Entry |
| --- | --- |
| Project name | Kryon — Passkey Funding for Stellar Perpetuals |
| Repository | [Public hackathon branch](https://github.com/SamyaDeb/KryonStellar/tree/codex/build-your-bridge) |
| Live demo | [Wallet-free testnet demo and receipts](https://kryonprotocol.live/onboarding/demo) |
| Demo video | [Narrated walkthrough](https://kryonprotocol.live/onboarding/kryon-demo-2026-12-17.mp4) |
| Builder Profile | Paste the captain’s verified Stellar Passport Builder Profile URL |
| GitHub Profile | [SamyaDeb](https://github.com/SamyaDeb), if this is the captain’s linked account |

## What does it do?

Kryon is a perpetual-futures venue on Stellar. Its new passkey funding pilot lets a trader start with a device passkey instead of creating a seed phrase, then send test USDC into a prepared Kryon trading account. On December 17, a real device authorized the transfer of 0.10 test USDC. The trading account deposited it, opened and closed a 1 XLM-PERP position against a prepared testnet maker, and withdrew the full collateral. The wallet-free demo gives judges seven Stellar Testnet receipts they can verify in a browser. Our existing trading account signs the orders.

## How does it use Stellar?

Passkey Kit deploys a Soroban smart wallet and uses WebAuthn to authorize a test USDC Stellar Asset Contract transfer. Stellar Channels sponsors the wallet deployment and transfer. Kryon’s off-chain matcher pairs signed orders and sends fills to Soroban, where the gateway, vault and engine enforce settlement and margin. A separate keeper dry run on December 17 at 12:18:17 IST compared the three-exchange XLM median with Reflector and observed 22 bps of divergence against a 300 bps limit. During the hackathon we built the passkey funding pilot, recovered the live testnet trading path and added public evidence. The underlying venue and Reflector integration predate the event.

## Release evidence

- [Hackathon implementation commit](https://github.com/SamyaDeb/KryonStellar/commit/10b9cb2de8ff2600e55ff289432397b0b226ba9b) and [pre-event source baseline](https://github.com/SamyaDeb/KryonStellar/tree/d8d91a2048e4b83f3a35aace5eec99eadfe823c3)
- [Seven chain receipts and the Reflector check](https://kryonprotocol.live/onboarding/demo). Stellar Horizon reconfirmed each transaction and its ledger. The video shows live browser screens and the dated evidence from the earlier signing and trading run.
- Client lint passed with three image warnings. All 43 tests, TypeScript and the production build passed. Two clean browser contexts verified the public page at desktop and mobile widths. A simulated cancellation followed by a virtual passkey retry recovered the original transfer receipt without a second relay request.
- The live release check at 12:57 IST on December 17 verified the rebuilt terminal without its previous paused banner. The WebSocket now uses the same expiry filter as the REST book and matcher. The trader opened and closed 1 XLM-PERP at 0.1185 test USDC, both accounts ended flat, and the trader withdrew 0.10 test USDC. Horizon confirmed the deposit, both settlements and the withdrawal. [Fresh release receipts](https://kryonprotocol.live/onboarding/demo#release-check)
- REST and WebSocket agreed on the team-funded 1 XLM bid at 0.1177 and the 1 XLM ask at 0.1190. The maker left 0.20 test USDC as collateral. Both quotes can fill and expire on December 21 at 09:00 IST. The recorded video shows the earlier terminal build. [Live XLM-PERP terminal](https://kryonprotocol.live/trade/XLM-PERP)

## Captain’s final checks

Confirm the Builder Profile URL and connected GitHub account for every teammate. Organizer guidance on using a pre-existing venue remained unanswered in the public Q&A on December 17. The form copy and repository disclose the prior work. The Passport cutoff is **December 21 at 8:29 a.m. IST**. The team’s target is December 20 IST. [Event and submission portal](https://demo.stellarpassport.xyz/hackathons/build-your-bridge-hackathon) · [Organizer Q&A](https://demo.stellarpassport.xyz/api/hackathons/build-your-bridge-hackathon/questions)
