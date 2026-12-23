import type { Config } from "@docusaurus/types";
import type * as Preset from "@docusaurus/preset-classic";
import { themes as prismThemes } from "prism-react-renderer";

const config: Config = {
  title: "Kryon Protocol",
  tagline: "Decentralised perpetual futures on Stellar / Soroban",
  favicon: "img/favicon.svg",

  // Served from the same deployment as the trading client, under /docs.
  url: "https://client-eight-mu-71.vercel.app",
  baseUrl: "/docs/",
  // Emit non-trailing-slash routes so they line up with Next's default
  // trailing-slash handling + the /docs rewrites in client/next.config.ts.
  trailingSlash: false,
  organizationName: "kryon",
  projectName: "kryon-protocol",

  onBrokenLinks: "warn",

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: "warn",
    },
  },

  themes: ["@docusaurus/theme-mermaid"],

  i18n: { defaultLocale: "en", locales: ["en"] },

  presets: [
    [
      "classic",
      {
        docs: {
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
        },
        blog: false,
        theme: {
          customCss: "./src/css/custom.css",
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: { defaultMode: "dark", respectPrefersColorScheme: false },
    navbar: {
      // Clicking the logo / KRYON wordmark returns to the landing page (site
      // root), not the docs home. `href` is emitted as-is, so it escapes the
      // /docs/ baseUrl prefix. target _self keeps it in the same tab.
      logo: { alt: "Kryon", src: "img/wordmark.svg", width: 104, height: 21, href: "/", target: "_self" },
      items: [
        { type: "docSidebar", sidebarId: "docs", position: "left", label: "Documentation" },
        { href: "https://github.com/SamyaDeb/KryonStellar", label: "GitHub", position: "right" },
      ],
    },
    footer: {
      style: "dark",
      logo: { alt: "Kryon", src: "img/wordmark.svg", width: 124, height: 25, href: "/", target: "_self" },
      links: [
        {
          title: "Protocol",
          items: [
            { label: "System architecture", to: "/architecture/system-architecture" },
            { label: "Smart contracts", to: "/smart-contracts/overview" },
            { label: "Trading mechanics", to: "/trading-mechanics/order-lifecycle" },
          ],
        },
        {
          title: "Build",
          items: [
            { label: "Local development", to: "/developer-guides/local-development" },
            { label: "REST API", to: "/api-reference/rest-api" },
            { label: "WebSocket API", to: "/api-reference/websocket-api" },
          ],
        },
        {
          title: "Operate",
          items: [
            { label: "Deployment", to: "/operations/deployment" },
            { label: "Security model", to: "/security/threat-model" },
            { label: "Access control", to: "/security/access-control" },
          ],
        },
      ],
      copyright: `Kryon Protocol — built on Stellar / Soroban.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ["rust", "toml", "bash", "sql"],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
