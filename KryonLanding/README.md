# Kryon Protocol landing page

The [Next.js client](../client/next.config.ts) serves this page at `/`. Vite builds the original design separately so the trading terminal’s styles and wallet providers cannot affect the landing page. The [scene map](DESIGN.md) covers layout, timing and reduced motion.

## Content plan

| Section | What the visitor learns | Action |
| --- | --- | --- |
| Opening | Trade XLM perpetuals on Stellar Testnet using USDC, with up to 10× leverage on XLM-PERP. | Open the terminal or read the docs. |
| Protocol | One signature can cover several fills. The order book matches by price and time. Soroban checks margin and settles each fill. | Review the five trading mechanics. |
| Terminal | A preview of the trading terminal. The order book comes from `/api/markets/1` and says so; with too few quotes, or without the API, it shows a moving sample labelled “Sample order book”. The candles are hourly XLM prices from Binance. | Open the terminal. |
| Ecosystem | Varial signs orders, TradingView displays charts, Reflector provides a price cross-check and Soroban handles settlement. | Explore the linked tools. |
| Trader reviews | Six illustrative posts describe trading on Kryon. Replace them with approved trader quotes and corresponding ratings when available. | Launch the app. |

Check [network settings](../client/config/networks.ts), [market parameters](../client/config/index.ts), [execution rules](../docs/docs/04-trading-mechanics/matching.md) and the [deployment status](../README.md#status--roadmap) before changing product claims. The trading client still uses the name Freighter for [Varial](https://stellar.org/blog/foundation-news/freighter-is-now-varial).

## Run the integrated site

Use Node 22.12+ or Node 24 and npm. From the repository root, run the following on a fresh checkout.

```sh
npm --prefix client ci
npm --prefix docs ci
npm --prefix client run docs:build
npm --prefix client run dev
```

Open [the homepage](http://127.0.0.1:3000/). The client builds this folder into the ignored `client/public/landing` directory before development and production builds. Run `npm --prefix client run landing:build` to refresh that directory during development. The landing page itself requires no database or wallet. The [terminal setup](../README.md#quick-start) covers the services for live trading.

## Edit and verify

For hot reload, run `npm ci` and `npm run dev` here. Standalone preview links default to the client at `http://127.0.0.1:3000`. Set `VITE_APP_ORIGIN` for a different local port. The integrated build uses same-origin links.

Use `?demo` for the full desktop walkthrough, `?demo=trader` for the nebula, `?demo=ending` for the finale or `#footer` for the closing link. Any input stops the tour. Reduced motion displays still scenes.

Run `npm test` here for the Chrome checks against Vite. With the client running, use `LANDING_URL=http://127.0.0.1:3000 npm test` to include navigation into the trading terminal and back. Build the complete site with `npm --prefix ../client run build`.
