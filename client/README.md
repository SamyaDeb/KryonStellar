# Kryon · Frontend

Stellar/Soroban perpetual-futures DEX terminal (Next.js 16 + React 19). Launch market: **XLM-PERP**, USDC-settled, on Stellar **testnet**.

## Prerequisites

- [Bun](https://bun.sh)
- A WebAuthn-capable browser for native passkey wallets. Trading requires [Freighter](https://freighter.app) on **Stellar Testnet** or the optional Google login below.
- A desktop / large screen (≥ 1024px), the terminal is desktop-first

## Setup

For the [homepage and documentation](../KryonLanding/README.md#run-the-integrated-site), use Node 22.12+ or Node 24 with npm. The client builds the homepage from `../KryonLanding` before starting development or compiling for production.

```bash
bun install
```

Create `.env` (Next.js) **and** `.env.local` (the off-chain scripts read this):

```ini
DATABASE_URL="postgresql://…"                               # any PostgreSQL (Neon URLs supported)
ORACLE_PUBLISHER_SECRET="S…"                                 # authorized oracle publisher key
```

Order & market data uses the app's own `/api` routes (same-origin), no matcher/indexer URL needed.

## Wallet login

### Native Stellar passkeys

**Create a passkey wallet** registers a discoverable credential, deploys a Soroban smart wallet on Stellar Testnet, verifies its deployment and prompts for a fresh assertion. **Log in with a passkey** reconnects it. Use HTTPS or `http://localhost:3107` (or your dev server’s localhost port). Use the same hostname on return. Registration and verification can produce multiple device prompts. The browser stores the public wallet record in IndexedDB. A new browser may need the public Mercury indexer to discover it. Reconnection always requires device verification.

The browser uses [Stellar Passkey Kit](https://github.com/stellar/passkey-kit) directly. No Privy credentials or invite are needed. The development and production scripts bundle the isolated SDK 16 runtime from [the passkey pilot](../kryon-protocol/infra/passkey-spike/terminal.mjs) to avoid mixing it with the terminal’s SDK 15. A disposable browser account funded by Friendbot pays testnet fees. It cannot authorize spending from the passkey wallet. This integration is for Testnet only.

The smart wallet has a C-address. To send USDC to your trading account, connect Freighter or sign in with Google, then open the wallet dialog. If needed, choose **Connect passkey wallet** again after returning from Google. Check the destination and amount before authorizing the transfer. The trading account must have a USDC trustline. Transfer and deposit are separate steps. Kryon’s matcher requires an Ed25519 G-address for signed orders.

### Trading accounts

**Connect wallet** opens Freighter independently of Google and passkeys.

**Continue with Google** uses Privy. Enable [Google OAuth](https://docs.privy.io/authentication/user-authentication/login-methods/oauth) and allow the frontend origins in the Privy dashboard. Set `NEXT_PUBLIC_PRIVY_APP_ID` to the public app ID in `client/.env.local` or the web build environment, then restart development or rebuild. No app secret is needed. Ensure Stellar wallet creation and raw signing are allowed. Google login reuses the linked Stellar wallet or creates a user-owned Stellar wallet on first login.

On Testnet the browser checks Horizon and requests public XLM funding from Friendbot for a missing embedded account. If activation fails, retry from the wallet dialog. Use **Deposit** to approve the USDC trustline if needed before receiving USDC. Opening a wallet does not credit USDC.

## Run

```bash
bun run dev        # http://localhost:3000/  (Launch App opens /trade/XLM-PERP)
```

### Local order book

The order book is read from Postgres, so it is empty until something quotes. For a moving book without keys or on-chain settlement, create a database whose name ends in `_local`, point `DATABASE_URL` in `.env.local` at it, and apply the migrations:

```bash
createdb -h 127.0.0.1 kryon_local
(cd ../kryon-protocol && DATABASE_URL="postgresql://$USER@127.0.0.1:5432/kryon_local" npx prisma migrate deploy)
npm run dev:maker      # quotes XLM-PERP around the real price until you stop it
```

These are demo orders that can never settle. The script refuses to run against any other database.

### Off-chain services (run for live prices & fills)

```bash
bun run dev:oracle     # publish XLM price on-chain (~8s)
bun run dev:matcher    # match orders + settle fills on-chain
bun run dev:indexer    # sync on-chain state → DB
```

## Other

```bash
bun run build && bun run start   # production
bun run lint
```

## Routes

- `/` serves the Kryon Protocol landing page.
- `/trade/[market]`: trading terminal (e.g. `/trade/XLM-PERP`)
- `/portfolio`: account overview
- `/markets`: market list
- `/docs`: documentation (built from `../docs`)

Full service, API and configuration reference: [`docs/docs/05-infrastructure`](../docs/docs/05-infrastructure/backend-services.md), [`docs/docs/07-api-reference`](../docs/docs/07-api-reference/rest-api.md) and [`docs/docs/06-developer-guides`](../docs/docs/06-developer-guides/local-development.md).
