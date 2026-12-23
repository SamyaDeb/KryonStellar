"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { WalletConnect } from "@/features/wallet/components/WalletConnect";
import { NotificationBell } from "@/features/navbar/components/NotificationBell";
import { SettingsMenu } from "@/features/navbar/components/SettingsMenu";
import { DEFAULT_MARKET_SYMBOL } from "@/config";
import { NetworkBadge } from "@/features/network/components/NetworkBadge";
import { NetworkBanner } from "@/features/network/components/NetworkBanner";

const TABS = [
  { label: "Trade", href: `/trade/${DEFAULT_MARKET_SYMBOL}`, match: "/trade" },
  { label: "Markets", href: "/markets", match: "/markets" },
  { label: "Portfolio", href: "/portfolio", match: "/portfolio" },
  { label: "Activity", href: "/dashboard", match: "/dashboard" },
];

export function TopNav() {
  const pathname = usePathname() ?? "";
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className="app-nav relative shrink-0 border-b border-border"
      style={{ paddingTop: "max(6px, env(safe-area-inset-top))" }}
    >
      <div className="flex items-center justify-between gap-2 px-3 pb-[6px] sm:px-[14px]">
        <div className="flex min-w-0 items-center gap-2 sm:gap-[12px]">
          {/* Hamburger — mobile only */}
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[7px] text-muted-foreground hover:bg-background hover:text-foreground transition-colors md:hidden"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <a href="/" aria-label="KRYON" className="flex shrink-0 items-center select-none">
            <Image src="/landing/wordmark.svg" alt="" width={104} height={21} priority className="brand-mark h-4 w-auto sm:h-[21px]" />
          </a>

          {/* Desktop / tablet inline nav */}
          <nav className="hidden gap-[6px] md:flex">
            {TABS.map((t) => {
              const active = pathname.startsWith(t.match);
              return (
                <Link
                  key={t.label}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`px-[12px] py-[6px] rounded-[6px] text-[13px] font-medium transition-colors ${
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-[12px]">
          {/* Hidden on mobile, where it moves into the drawer — the badge plus
              the wallet button does not fit a phone-width bar. */}
          <NetworkBadge className="hidden sm:flex" />
          <WalletConnect />
          <NotificationBell />
          <SettingsMenu />
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setMenuOpen(false)}
          />
          <nav className="absolute inset-x-0 top-full z-50 border-b border-border bg-card p-2 shadow-[0_20px_40px_rgba(0,0,0,.5)] md:hidden">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-border px-2 pb-3 sm:hidden">
              <span className="text-[13px] font-medium text-muted-foreground">Network</span>
              <NetworkBadge />
            </div>
            {TABS.map((t) => {
              const active = pathname.startsWith(t.match);
              return (
                <Link
                  key={t.label}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-[8px] px-4 py-3 text-[15px] font-medium transition-colors ${
                    active ? "text-foreground" : "text-muted-foreground hover:bg-background hover:text-foreground"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </>
      )}

      <NetworkBanner />
    </header>
  );
}
