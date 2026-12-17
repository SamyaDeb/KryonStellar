import { Address, hash, scValToNative, StrKey, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { amount, passphrase, usdc, walletWasmHash } from "./onboarding-config.mjs";

const invalid = () => new Error("The transaction does not match the testnet onboarding action.");

export function checkTransaction(envelope, action, session, recipient) {
  const tx = TransactionBuilder.fromXDR(envelope, passphrase);
  const [op] = tx.operations ?? [];
  if (tx.operations?.length !== 1 || op?.type !== "invokeHostFunction") throw invalid();
  if (action === "deploy") {
    if (op.func.switch().name !== "hostFunctionTypeCreateContractV2") throw invalid();
    const creation = op.func.createContractV2();
    const executable = creation.executable();
    const preimage = creation.contractIdPreimage();
    if (executable.switch().name !== "contractExecutableWasm" || executable.wasmHash().toString("hex") !== walletWasmHash ||
        preimage.switch().name !== "contractIdPreimageFromAddress") throw invalid();
    const input = xdr.HashIdPreimage.envelopeTypeContractId(new xdr.HashIdPreimageContractId({
      networkId: hash(Buffer.from(passphrase)), contractIdPreimage: preimage,
    }));
    return StrKey.encodeContract(hash(input.toXDR()));
  }
  if (action !== "transfer" || !session.wallet || op.func.switch().name !== "hostFunctionTypeInvokeContract") throw invalid();
  const invoke = op.func.invokeContract();
  const args = invoke.args().map(scValToNative);
  if (Address.fromScAddress(invoke.contractAddress()).toString() !== usdc || invoke.functionName().toString() !== "transfer" ||
      args.length !== 3 || args[0] !== session.wallet || args[1] !== recipient || args[2] !== amount) throw invalid();
  if (op.auth.length !== 1) throw invalid();
  const [auth] = op.auth;
  const credentials = auth.credentials();
  const root = auth.rootInvocation();
  if (credentials.switch().name !== "sorobanCredentialsAddressV2" ||
      Address.fromScAddress(credentials.addressV2().address()).toString() !== session.wallet || root.subInvocations().length ||
      root.function().switch().name !== "sorobanAuthorizedFunctionTypeContractFn" ||
      !root.function().contractFn().toXDR().equals(invoke.toXDR())) throw invalid();
  return session.wallet;
}
