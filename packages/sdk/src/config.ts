/**
 * Runtime configuration. Apps pass in their own env (Vite exposes VITE_*),
 * so the SDK never reads process.env or import.meta.env itself.
 */
export interface KiddoConfig {
  rpcUrl: string;
  networkPassphrase: string;
  accountWasmHash: string;
  webauthnVerifierAddress: string;
  relayerUrl?: string;
  allowanceContract: string;
  teenPolicyContract: string;
  faucetContract?: string;
  shopAddress?: string;
  tokenContract: string;
  tokenCode: string;
  anchorDomain: string;
}

type Env = Record<string, string | undefined>;

function required(env: Env, key: string): string {
  const value = env[key];
  if (!value) throw new Error(`Missing ${key}. Copy .env.example to .env or run pnpm deploy:testnet.`);
  return value;
}

export function configFromEnv(env: Env): KiddoConfig {
  return {
    rpcUrl: required(env, "VITE_RPC_URL"),
    networkPassphrase: required(env, "VITE_NETWORK_PASSPHRASE"),
    accountWasmHash: required(env, "VITE_ACCOUNT_WASM_HASH"),
    webauthnVerifierAddress: required(env, "VITE_WEBAUTHN_VERIFIER_ADDRESS"),
    relayerUrl: env.VITE_RELAYER_URL || undefined,
    allowanceContract: required(env, "VITE_ALLOWANCE_CONTRACT"),
    teenPolicyContract: required(env, "VITE_TEEN_POLICY_CONTRACT"),
    faucetContract: env.VITE_FAUCET_CONTRACT || undefined,
    shopAddress: env.VITE_SHOP_ADDRESS || undefined,
    tokenContract: required(env, "VITE_TOKEN_CONTRACT"),
    tokenCode: env.VITE_TOKEN_CODE || "EURK",
    anchorDomain: env.VITE_ANCHOR_DOMAIN || "testanchor.stellar.org",
  };
}
