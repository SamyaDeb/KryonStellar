"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import { useWalletStore } from "@/stores/wallet";
import { freighterGetAddress, isOnExpectedNetwork } from "@/lib/stellar/freighter";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { WalletDialog, type GoogleActions } from "./WalletDialog";

const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();
const PrivyWallet = dynamic(() => import("./PrivyWallet"), {
  ssr: false,
});

export function WalletManager() {
  const [google, setGoogle] = useState<GoogleActions>();
  const [unavailable, setUnavailable] = useState(false);
  const kind = useWalletStore((s) => s.signer?.kind);
  const requested = useRef(false);

  // Restore a Google session across the OAuth redirect and same-tab reloads.
  // A passkey or Freighter session never needs the Privy SDK.
  const [loadGoogle, setLoadGoogle] = useState(() =>
    Boolean(appId) && typeof window !== "undefined" && sessionStorage.getItem("kryon.google") === "1"
  );

  function startGoogle() {
    sessionStorage.setItem("kryon.google", "1");
    requested.current = true;
    setLoadGoogle(true);
  }

  useEffect(() => {
    if (!loadGoogle || !google || google.loading || !requested.current) return;
    requested.current = false;
    if (!google.signedIn) {
      void google.google().catch(() => {
        sessionStorage.removeItem("kryon.google");
        setGoogle(undefined);
        setLoadGoogle(false);
        setUnavailable(true);
      });
    }
  }, [loadGoogle, google]);

  function stopGoogle() {
    sessionStorage.removeItem("kryon.google");
    requested.current = false;
    setLoadGoogle(false);
    setGoogle(undefined);
  }

  // Only poll an explicitly chosen extension. A pre-authorized Freighter
  // account must never take over a passkey login or undo a disconnect.
  useEffect(() => {
    if (kind === "privy" || sessionStorage.getItem("kryon.freighter") !== "1") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      const address = await freighterGetAddress();
      const ok = address && await isOnExpectedNetwork();
      const state = useWalletStore.getState();
      if (cancelled || state.signer?.kind === "privy" || !sessionStorage.getItem("kryon.freighter")) return;
      if (!address) {
        sessionStorage.removeItem("kryon.freighter");
        state.disconnect();
        return;
      }
      if (address !== state.address) state.connect({ kind: "freighter", address }, !ok);
      else if (state.wrongNetwork !== !ok) state.setWrongNetwork(!ok);
      timer = setTimeout(refresh, 3000);
    }
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [kind]);

  return (
    <>
      <WalletDialog auth={google} unavailable={unavailable}
        startGoogle={startGoogle} stopGoogle={stopGoogle} loadingGoogle={loadGoogle && !google} />
      {appId && loadGoogle && !unavailable && (
        <ErrorBoundary fallback={<></>} onError={() => {
          setUnavailable(true);
          stopGoogle();
          const wallet = useWalletStore.getState();
          if (wallet.signer?.kind === "privy") wallet.disconnect();
        }}>
          <PrivyWallet appId={appId} onChange={setGoogle} />
        </ErrorBoundary>
      )}
    </>
  );
}
