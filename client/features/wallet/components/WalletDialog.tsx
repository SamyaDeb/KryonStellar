"use client";

import Image from "next/image";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Fingerprint, KeyRound, LogOut, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useWalletStore } from "@/stores/wallet";
import { freighterConnect, freighterIsInstalled, isOnExpectedNetwork } from "@/lib/stellar/freighter";
import { activateTestnetAccount } from "@/lib/stellar/activate";
import { NETWORK, NETWORK_LABEL } from "@/config";
import { AddressButton, PasskeyAccount } from "./PasskeyAccount";

export interface GoogleActions {
  loading: boolean;
  google: () => Promise<void>;
  logout: () => Promise<void>;
  signedIn: boolean;
  failed: boolean;
  retry: () => void;
  oauthError: boolean;
}

const option = "flex items-center justify-center gap-2.5 rounded-[10px] border border-input bg-card py-3 text-[13px] font-medium hover:enabled:border-ring/70 hover:enabled:bg-accent transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-55";

export function WalletDialog({ auth, unavailable, startGoogle, stopGoogle, loadingGoogle }: {
  auth?: GoogleActions;
  unavailable: boolean;
  startGoogle: () => void;
  stopGoogle: () => void;
  loadingGoogle: boolean;
}) {
  const { signer, passkey, setPasskey, dialogOpen, setDialogOpen, connect, disconnect, wrongNetwork } = useWalletStore();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [install, setInstall] = useState(false);
  const embedded = signer?.kind === "privy";
  const activation = useQuery({
    queryKey: ["stellar-activation", signer?.address],
    enabled: embedded,
    queryFn: () => activateTestnetAccount(signer!.address).then(() => true),
    retry: false, staleTime: Infinity, refetchInterval: false,
  });

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError("");
    setInstall(false);
    try {
      await action();
    } catch (e) {
      const reason = e instanceof Error ? e : null;
      const cause = reason?.cause instanceof Error ? reason.cause : reason;
      if (cause?.name === "NotAllowedError" || /cancel|timed out/i.test(cause?.message ?? "")) {
        setError("Passkey prompt cancelled or timed out. Try again when ready.");
      } else if (/resolve a wallet|lookup|indexer/i.test(reason?.message ?? "")) {
        setError("Couldn’t find this wallet. Try the browser and domain where you created it.");
      } else if (/deploy|Stellar Testnet/.test(label)) {
        setError("Stellar couldn’t confirm wallet creation. Retry here, or log in if your wallet was created.");
      } else {
        setError("Couldn’t complete your request. Please try again.");
      }
    } finally {
      setBusy("");
    }
  }

  async function connectWallet() {
    if (!await freighterIsInstalled()) {
      setInstall(true);
      return;
    }
    const address = await freighterConnect();
    if (!address) throw new Error("No account selected.");
    const ok = await isOnExpectedNetwork();
    stopGoogle();
    sessionStorage.setItem("kryon.freighter", "1");
    connect({ kind: "freighter", address }, !ok);
    if (!ok) toast.warning(`Switch Freighter to ${NETWORK_LABEL}.`);
  }

  async function logOut() {
    if (embedded || (!signer && auth?.signedIn)) await auth?.logout();
    stopGoogle();
    sessionStorage.removeItem("kryon.freighter");
    disconnect();
  }

  function openPasskey(create: boolean) {
    if (!window.isSecureContext || !window.PublicKeyCredential || !window.indexedDB) {
      setError("Use a passkey-compatible browser on HTTPS or localhost.");
      return;
    }
    if (/^[0-9.]+$/.test(location.hostname) || location.hostname.includes(":")) {
      setError("Open this page at localhost instead of an IP address to use passkeys.");
      return;
    }
    if (!signer) stopGoogle();
    void run(create ? "Creating your Stellar Testnet wallet…" : "Waiting for your passkey…", async () => {
      const { openPasskeyWallet } = await import("@/lib/stellar/passkey-runtime");
      const wallet = await openPasskeyWallet(NETWORK, create, setBusy);
      setPasskey(wallet);
      toast.success(create ? "Passkey wallet created" : "Passkey wallet connected");
    });
  }

  function openGoogle() {
    if (unavailable) return setError("Google sign-in is unavailable. Try a passkey or Freighter.");
    if (!process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim()) {
      setError("Google sign-in needs a Privy App ID. You can use a Stellar passkey or Freighter now.");
      return;
    }
    setInstall(false);
    setError("");
    if (!auth) startGoogle();
    else void run("Opening Google…", auth.google);
  }

  const settingUp = !signer && auth?.signedIn;
  const logoutButton = (
    <button className={option} disabled={!!busy} onClick={() => run("Logging out…", logOut)}>
      <LogOut size={16} /> {signer?.kind === "freighter" ? "Disconnect wallet" : "Log out"}
    </button>
  );

  return (
    <>
      {embedded && (activation.isFetching || activation.isError) && !dialogOpen && (
        <button className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-input bg-card px-4 py-3 text-xs shadow-lg" onClick={() => setDialogOpen(true)}>
          {activation.isFetching ? "Activating Stellar wallet…" : "Wallet activation failed. Retry"}
        </button>
      )}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setError(""); setInstall(false); setDialogOpen(open);
      }}>
        <DialogContent className="app-card max-h-[92dvh] gap-3 overflow-y-auto rounded-[20px] border p-6 text-center sm:max-w-[396px] sm:p-7">
          <Image src="/landing/mark.svg" alt="" width={34} height={37} className="brand-mark mx-auto mb-1" />
          <DialogTitle className="text-[22px] font-semibold tracking-tight">
            {signer || passkey ? "Your wallet" : "Log in to Kryon"}
          </DialogTitle>
          <DialogDescription className="mb-2 text-[13px]">
            {signer || passkey ? NETWORK_LABEL : "Create a Stellar wallet or use your existing one."}
          </DialogDescription>
          {passkey && <PasskeyAccount key={passkey.address} busy={!!busy} run={run} />}
          {signer ? (
            <>
              <p className="text-left text-xs font-medium">{embedded ? "Google · Privy" : "Freighter"} trading account</p>
              <AddressButton address={signer.address} />
              {wrongNetwork && <p className="text-xs text-amber-300">Switch Freighter to {NETWORK_LABEL}.</p>}
              {embedded && (activation.isFetching || activation.isError) && (
                <button disabled={activation.isFetching} className={option} onClick={() => activation.refetch()}>
                  {activation.isFetching ? "Activating wallet…" : "Retry Stellar activation"}
                </button>
              )}
              {logoutButton}
            </>
          ) : settingUp ? (
            <>
              {auth.failed ? (
                <>
                  <p role="alert" className="text-xs text-amber-300">We couldn’t open your Stellar wallet.</p>
                  <button className={option} onClick={auth.retry}>Try again</button>
                </>
              ) : <p role="status" className="text-sm">Opening your Stellar wallet…</p>}
              {logoutButton}
            </>
          ) : (
            <>
              <button className={option} disabled={!!busy || loadingGoogle || auth?.loading} onClick={openGoogle}>
                <GoogleIcon /> {loadingGoogle || auth?.loading ? "Opening Google…" : "Continue with Google"}
              </button>
              {!passkey && (
                <>
                  <button className={option} disabled={!!busy} onClick={() => openPasskey(false)}>
                    <Fingerprint size={19} /> Log in with a passkey
                  </button>
                  <button className={option} disabled={!!busy} onClick={() => openPasskey(true)}>
                    <KeyRound size={18} /> Create a passkey wallet
                  </button>
                  <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                    Passkeys control a Stellar smart wallet. Use Google or Freighter to sign trades.
                  </p>
                </>
              )}
              <div className="flex items-center gap-3 text-xs text-subtle before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</div>
              <button className="glow-primary flex items-center justify-center gap-2.5 rounded-[10px] py-3 text-[13px] font-semibold disabled:opacity-50"
                disabled={!!busy} onClick={() => run("Opening Freighter…", connectWallet)}>
                <Wallet size={18} /> Connect wallet
              </button>
              {install ? <a className="text-xs text-ring underline" href="https://www.freighter.app/" target="_blank" rel="noopener noreferrer">Install Freighter, then try again</a>
                : <span className="text-xs text-subtle">Freighter · {NETWORK_LABEL}</span>}
            </>
          )}
          {signer && !passkey && (
            <button className={option} disabled={!!busy} onClick={() => openPasskey(false)}>
              <Fingerprint size={19} /> Connect passkey wallet
            </button>
          )}
          {busy && <p role="status" className="text-xs text-muted-foreground">{busy}</p>}
          {(error || (unavailable && !signer) || (auth?.oauthError && !signer)) && (
            <p role="alert" className="text-xs text-amber-300">{error || "Google sign-in didn’t finish. Try again."}</p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6V21H20c2.3-2.1 3.5-5.1 3.5-8.7Z"/>
      <path fill="#34A853" d="M12 24c3.3 0 6-1.1 8-3l-3.9-2.9c-1 .7-2.4 1.1-4.1 1.1a7.2 7.2 0 0 1-6.8-5H1.3v3A12 12 0 0 0 12 24Z"/>
      <path fill="#FBBC05" d="M5.2 14.2a7.2 7.2 0 0 1 0-4.5v-3H1.3a12 12 0 0 0 0 10.5Z"/>
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.7 1.8l3.5-3.4A12 12 0 0 0 1.3 6.7l3.9 3A7.2 7.2 0 0 1 12 4.8Z"/>
    </svg>
  );
}
