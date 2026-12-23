// Implemented by kryon-protocol/infra/passkey-spike/terminal.mjs.
import type { NETWORK } from "@/config";

export interface PasskeyWallet {
  address: string;
  disconnect: () => void;
  transfer: (asset: string, recipient: string, amount: bigint) => Promise<string>;
}

export function openPasskeyWallet(
  network: typeof NETWORK,
  create: boolean,
  progress: (message: string) => void,
): Promise<PasskeyWallet>;
