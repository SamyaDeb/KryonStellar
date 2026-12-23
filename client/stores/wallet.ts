"use client";

import { create } from "zustand";
import type { PasskeyWallet } from "@/lib/stellar/passkey-runtime";
import type { StellarSigner } from "@/lib/stellar/signer";

interface WalletState {
  // The order gateway accepts G-addresses only. The C-address is a separate
  // funding account and must never reach the matcher or Freighter signing path.
  passkey: PasskeyWallet | null;
  setPasskey: (passkey: PasskeyWallet | null) => void;
  signer: StellarSigner | null;
  address: string | null;
  connected: boolean;
  wrongNetwork: boolean;
  dialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  openLogin: () => void;
  connect: (signer: StellarSigner, wrongNetwork?: boolean) => void;
  setWrongNetwork: (v: boolean) => void;
  disconnect: () => void;
}

const disconnected = { signer: null, address: null, connected: false, wrongNetwork: false };

export const useWalletStore = create<WalletState>((set) => ({
  ...disconnected,
  passkey: null,
  setPasskey: (passkey) => set({ passkey }),
  dialogOpen: false,
  setDialogOpen: (dialogOpen) => set({ dialogOpen }),
  openLogin: () => set({ dialogOpen: true }),
  connect: (signer, wrongNetwork = false) =>
    set({ signer, address: signer.address, connected: true, wrongNetwork, dialogOpen: false }),
  setWrongNetwork: (wrongNetwork) => set({ wrongNetwork }),
  disconnect: () => set({ ...disconnected, dialogOpen: false }),
}));
