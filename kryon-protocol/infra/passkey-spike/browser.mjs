import { PasskeyKit, SACClient } from "passkey-kit";
import { IndexedDBStorage } from "passkey-kit/storage";

const network = {
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
};
const kit = new PasskeyKit({
  ...network,
  walletWasmHash: "97ce047884106b1c6c3bb40b8973cc48db1c4dad95c9e20462bf2c701daa764e",
  requireUserVerification: true,
  storage: new IndexedDBStorage(),
});
let pendingWallet;

globalThis.kryonPhase1 = {
  async create() {
    pendingWallet = await kit.createWallet("Kryon testnet", "Kryon Phase 1 smoke test");
    return { contractId: pendingWallet.contractId, xdr: pendingWallet.signedTx };
  },
  async confirm(hash) {
    const birth = await kit.confirmWalletCreation(pendingWallet, hash);
    return { contractId: pendingWallet.contractId, keyId: pendingWallet.keyIdBase64, ledger: birth.creationLedger };
  },
  async reconnect(keyId) {
    const connected = await kit.connectWallet({ keyId });
    return connected.contractId;
  },
  async signUsdc({ recipient, amount }) {
    if (!kit.contractId) throw new Error("Connect the passkey wallet first");
    const token = new SACClient(network).getSACClient("CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA");
    const tx = await token.transfer({ from: kit.contractId, to: recipient, amount: BigInt(amount) });
    await kit.sign(tx);
    return tx.toXDR();
  },
};
