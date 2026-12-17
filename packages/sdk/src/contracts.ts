import { contract } from "@stellar/stellar-sdk";
import type { KiddoConfig } from "./config.js";

/**
 * Typed-enough clients for the Kiddo contracts. `Client.from` reads the
 * contract spec from the network, so no generated bindings are needed.
 * Swap for `stellar contract bindings typescript` output once the
 * interfaces settle.
 */
async function clientFor(config: KiddoConfig, contractId: string, publicKey?: string) {
  return contract.Client.from({
    contractId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
    publicKey,
  });
}

export interface Plan {
  token: string;
  amount: bigint;
  period_secs: bigint;
  max_backlog: number;
  balance: bigint;
  last_claim: bigint;
  paused: boolean;
}

export interface TeenPolicyParams {
  per_payment_cap: bigint;
  period_cap: bigint;
  period_ledgers: number;
  blocked: string[];
}

/** Read-only helpers. Write calls go through the smart account (see wallet.ts). */
export async function getPlan(config: KiddoConfig, parent: string, teen: string): Promise<Plan> {
  const c = (await clientFor(config, config.allowanceContract)) as unknown as {
    get_plan(a: { parent: string; teen: string }): Promise<{ result: Plan }>;
  };
  return (await c.get_plan({ parent, teen })).result;
}

export async function getClaimable(config: KiddoConfig, parent: string, teen: string): Promise<bigint> {
  const c = (await clientFor(config, config.allowanceContract)) as unknown as {
    claimable(a: { parent: string; teen: string }): Promise<{ result: bigint }>;
  };
  return (await c.claimable({ parent, teen })).result;
}

export async function getRemaining(
  config: KiddoConfig,
  smartAccount: string,
  contextRuleId: number,
): Promise<bigint> {
  const c = (await clientFor(config, config.teenPolicyContract)) as unknown as {
    remaining(a: { smart_account: string; context_rule_id: number }): Promise<{ result: bigint }>;
  };
  return (await c.remaining({ smart_account: smartAccount, context_rule_id: contextRuleId })).result;
}
