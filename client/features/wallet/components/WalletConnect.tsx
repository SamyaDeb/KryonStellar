"use client";

import { useWalletStore } from "@/stores/wallet";
import { shortenAddress } from "@/lib/format";

export function WalletConnect() {
  const { address: tradingAddress, passkey, wrongNetwork, setDialogOpen } = useWalletStore();
  const address = tradingAddress ?? passkey?.address;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => setDialogOpen(true)}
      className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-[12.5px] sm:px-[18px] sm:py-[10px] sm:text-[13.5px] ${
        !address ? "glow-primary font-semibold tracking-[.01em]" :
        wrongNetwork ? "border border-amber-500/40 bg-amber-500/10 text-amber-400" :
        "active-control font-mono hover:brightness-110"
      }`}
    >
      {address ? wrongNetwork ? "Wrong network" : shortenAddress(address) : "Log in"}
    </button>
  );
}
