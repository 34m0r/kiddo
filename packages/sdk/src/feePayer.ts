import { Keypair, rpc } from "@stellar/stellar-sdk";
import type { KiddoConfig } from "./config.js";

const FRIENDBOT = "https://friendbot.stellar.org";

/**
 * Testnet only. When no fee relayer is configured, each browser makes its own
 * throwaway fee-paying key, funds it from Friendbot, and keeps it in local
 * storage. Users never see or need XLM. In production a fee relayer replaces
 * this (OpenZeppelin Relayer / Channels).
 */
export async function ensureFeePayer(
  config: KiddoConfig,
  storage: Pick<Storage, "getItem" | "setItem">,
  key = "kiddo.feePayer",
): Promise<string> {
  let secret = storage.getItem(key);
  if (!secret) {
    secret = Keypair.random().secret();
    storage.setItem(key, secret);
  }
  const kp = Keypair.fromSecret(secret);
  const server = new rpc.Server(config.rpcUrl);
  try {
    await server.getAccount(kp.publicKey());
  } catch {
    if (!config.networkPassphrase.startsWith("Test SDF Network")) {
      throw new Error("No fee relayer configured, and Friendbot only exists on testnet.");
    }
    const res = await fetch(`${FRIENDBOT}/?addr=${kp.publicKey()}`);
    if (!res.ok) throw new Error("Could not fund the testnet fee payer from Friendbot.");
  }
  return secret;
}
