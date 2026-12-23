"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, LogOut } from "lucide-react";
import { toast } from "sonner";
import { SETTLEMENT_ASSET, STELLAR_EXPERT_URL } from "@/config";
import { useWalletStore } from "@/stores/wallet";
import { getTokenBalance } from "@/lib/stellar/contracts";
import { hasTrustline } from "@/lib/stellar/collateral";
import { parseUsdc, formatUsdc } from "@/lib/stellar/passkey-amount";

export function AddressButton({ address }: { address: string }) {
  return (
    <button className="flex w-full items-center gap-3 rounded-lg border border-input bg-background/50 p-3 text-left hover:border-ring"
      aria-label={`Copy address ${address}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
          toast.success("Address copied");
        } catch { toast.error("Select the address and copy it manually."); }
      }}>
      <span className="break-all font-mono text-xs">{address}</span>
      <Copy size={16} className="shrink-0" />
    </button>
  );
}

export function PasskeyAccount({ busy, run }: {
  busy: boolean;
  run: (label: string, action: () => Promise<void>) => Promise<void>;
}) {
  const { passkey, setPasskey, address, wrongNetwork, setDialogOpen } = useWalletStore();
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState("");
  const client = useQueryClient();
  const token = SETTLEMENT_ASSET.contract;
  const balance = useQuery({
    queryKey: ["walletBalance", passkey?.address, token],
    queryFn: () => getTokenBalance(passkey!.address, token),
    enabled: !!passkey,
  });
  if (!passkey) return null;
  const raw = parseUsdc(amount);
  const tooMuch = raw > (balance.data ?? 0n);

  async function transfer() {
    if (!passkey || !address || raw <= 0n || tooMuch) return;
    setReceipt("");
    if (!await hasTrustline(address, SETTLEMENT_ASSET)) {
      toast.error("Open Deposit and add the USDC trustline to your trading account first.");
      return;
    }
    const current = useWalletStore.getState();
    if (address !== current.address || current.passkey !== passkey) throw new Error("Wallet changed");
    const hash = await passkey.transfer(token, address, raw);
    setReceipt(hash);
    setAmount("");
    void client.invalidateQueries({ queryKey: ["walletBalance"] });
  }

  return (
    <section className="grid gap-2 text-left text-xs">
      <div className="flex justify-between font-medium">
        <span>Stellar passkey wallet</span>
        <span className="text-ring">{balance.data !== undefined ? `${formatUsdc(balance.data)} USDC` : "—"}</span>
      </div>
      <AddressButton address={passkey.address} />
      {address ? (
        <>
          <label htmlFor="fund-trading" className="mt-1 text-muted-foreground">Send USDC to your trading account below</label>
          <div className="flex gap-2">
            <input id="fund-trading" inputMode="decimal" placeholder="0.00" value={amount}
              className="min-w-0 flex-1 rounded-lg border border-input bg-background p-2.5 font-mono"
              disabled={busy} onChange={(event) => setAmount(event.target.value)} />
            <button className="glow-primary rounded-lg px-4 font-medium disabled:opacity-50"
              disabled={busy || !raw || tooMuch || wrongNetwork}
              onClick={() => run("Confirm the transfer with your passkey…", transfer)}>Send USDC</button>
          </div>
          {tooMuch && <p className="text-amber-300">Insufficient USDC in your passkey wallet.</p>}
          {receipt && <a className="text-ring underline" href={`${STELLAR_EXPERT_URL}/tx/${receipt}`} target="_blank" rel="noreferrer">View confirmed transfer</a>}
        </>
      ) : (
        <p className="leading-relaxed text-muted-foreground">You’re logged in. Connect a trading account to fund it from this wallet and sign orders.</p>
      )}
      <button disabled={busy} className="flex items-center justify-center gap-2 py-2 text-muted-foreground hover:text-foreground"
        onClick={() => {
          passkey.disconnect();
          setPasskey(null);
          if (!address) setDialogOpen(false);
        }}>
        <LogOut size={14} /> Log out of passkey wallet
      </button>
    </section>
  );
}
