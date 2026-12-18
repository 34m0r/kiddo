import { SmartAccountKit, LocalStorageAdapter } from "smart-account-kit";
import type { KiddoConfig } from "./config.js";

/**
 * One Smart Account Kit instance per app. Passkeys are stored by the browser;
 * the kit keeps only credential ids and contract ids in local storage.
 */
export function createKit(
  config: KiddoConfig,
  storagePrefix = "kiddo",
  feePayerSecret?: string,
): SmartAccountKit {
  return new SmartAccountKit({
    // Without a relayer, a fee-paying key submits and deploys (see feePayer.ts).
    deployerSecret: config.relayerUrl ? undefined : feePayerSecret,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
    accountWasmHash: config.accountWasmHash,
    webauthnVerifierAddress: config.webauthnVerifierAddress,
    relayerUrl: config.relayerUrl,
    storage: new LocalStorageAdapter(storagePrefix),
  });
}

export interface NewWallet {
  contractId: string;
  credentialId: string;
}

/** Create a passkey-backed smart account (parent or teen). */
export async function createPasskeyWallet(
  kit: SmartAccountKit,
  userName: string,
): Promise<NewWallet> {
  const result = await kit.createWallet("Kiddo", userName, { autoSubmit: true });
  if (result.submitResult && !result.submitResult.success) {
    throw new Error(`Wallet deployment failed: ${String(result.submitResult.error ?? "unknown error")}`);
  }
  return { contractId: result.contractId, credentialId: result.credentialId };
}

/** Reconnect a wallet created earlier on this device, if any. */
export async function reconnect(kit: SmartAccountKit): Promise<string | undefined> {
  const result = await kit.connectWallet();
  return result?.contractId;
}

/**
 * TODO(day 3): add the two context rules to the teen's account.
 *  1. "teen alone": CallContract(token), signer = teen passkey,
 *     policy = teen-policy contract with TeenPolicyParams.
 *  2. "teen + parent": Default, signers = teen passkey + parent passkey,
 *     no policy (all signers required).
 * See docs/architecture.md.
 */
export async function installTeenRules(): Promise<never> {
  throw new Error("installTeenRules is not implemented yet (planned for Dec 21).");
}
export type { SmartAccountKit } from "smart-account-kit";
