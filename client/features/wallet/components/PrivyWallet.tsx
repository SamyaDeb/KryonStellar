"use client";

import {
  PrivyProvider, usePrivy, useLoginWithOAuth,
} from "@privy-io/react-auth";
import { useCreateWallet, useSignRawHash } from "@privy-io/react-auth/extended-chains";
import { StrKey } from "@stellar/stellar-sdk";
import { useEffect, useRef, useState } from "react";
import { useWalletStore } from "@/stores/wallet";
import type { GoogleActions } from "./WalletDialog";

type Props = { onChange: (actions: GoogleActions) => void };

export default function PrivyWallet({ appId, onChange }: Props & { appId: string }) {
  return (
    <PrivyProvider appId={appId} config={{
      appearance: { theme: "dark", accentColor: "#9298ff", logo: "/landing/mark.svg" },
      loginMethods: ["google"],
      embeddedWallets: {
        ethereum: { createOnLogin: "off" },
        solana: { createOnLogin: "off" },
      },
    }}>
      <StellarSession onChange={onChange} />
    </PrivyProvider>
  );
}

function StellarSession({ onChange }: Props) {
  const { ready, authenticated, user, logout } = usePrivy();
  const { initOAuth, loading, state } = useLoginWithOAuth();
  const { createWallet } = useCreateWallet();
  const { signRawHash } = useSignRawHash();
  const [failed, setFailed] = useState(false);
  const pending = useRef<{ id: string; address: Promise<string> } | null>(null);
  const sdk = useRef({ signRawHash, createWallet });
  useEffect(() => { sdk.current = { signRawHash, createWallet }; }, [signRawHash, createWallet]);

  const userId = authenticated ? user?.id : undefined;
  const account = user?.linkedAccounts.find((a) =>
    a.type === "wallet" && a.chainType === "stellar" &&
    a.walletClientType === "privy" && a.userCanSign !== false);
  const existing = account?.type === "wallet" ? account.address : undefined;
  const kind = useWalletStore((s) => s.signer?.kind);

  useEffect(() => {
    if (!ready || kind === "freighter") return;
    const store = useWalletStore.getState();
    if (!userId) {
      pending.current = null;
      if (kind === "privy") store.disconnect();
      return;
    }
    if (failed) return;
    if (existing && store.address === existing) return;
    if (kind === "privy" && pending.current?.id === userId && !existing) return;
    if (kind === "privy") store.disconnect();
    // Share the one creation request across Strict Mode effect replays and
    // user metadata refreshes. Signing stays inside the authenticated SDK.
    if (pending.current?.id !== userId || existing) {
      pending.current = {
        id: userId,
        address: existing ? Promise.resolve(existing) :
          sdk.current.createWallet({ chainType: "stellar" }).then(({ wallet }) => wallet.address),
      };
    }
    let stopped = false;
    pending.current.address.then((address) => {
      if (stopped || useWalletStore.getState().signer?.kind === "freighter") return;
      if (!StrKey.isValidEd25519PublicKey(address)) throw new Error("Invalid Stellar address.");
      sessionStorage.removeItem("kryon.freighter");
      store.connect({
        kind: "privy", address,
        signHash: async (hash) => (await sdk.current.signRawHash({ address, chainType: "stellar", hash })).signature,
      });
    }).catch(() => {
      if (stopped) return;
      pending.current = null;
      setFailed(true);
      store.openLogin();
    });
    return () => { stopped = true; };
  }, [ready, userId, existing, failed, kind]);

  const oauthError = state.status === "error";
  useEffect(() => {
    if (oauthError && !authenticated && !kind) useWalletStore.getState().openLogin();
  }, [oauthError, authenticated, kind]);

  useEffect(() => {
    onChange({
      loading: !ready || loading,
      google: () => initOAuth({ provider: "google" }),
      logout: async () => { await logout(); setFailed(false); },
      signedIn: authenticated,
      failed,
      retry: () => setFailed(false),
      oauthError,
    });
  }, [onChange, ready, loading, initOAuth, logout, authenticated, failed, oauthError]);
  return null;
}
