import {
  Address,
  Operation,
  contract,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import type { SmartAccountKit } from "smart-account-kit";
import type { KiddoConfig } from "./config.js";

const servers = new Map<string, rpc.Server>();
function server(config: KiddoConfig): rpc.Server {
  let s = servers.get(config.rpcUrl);
  if (!s) {
    s = new rpc.Server(config.rpcUrl);
    servers.set(config.rpcUrl, s);
  }
  return s;
}

/** Read-only call: simulate and decode the return value. */
export async function readContract<T>(
  config: KiddoConfig,
  contractId: string,
  method: string,
  args: xdr.ScVal[],
): Promise<T> {
  const tx = await contract.AssembledTransaction.buildWithOp(
    Operation.invokeContractFunction({ contract: contractId, function: method, args }),
    {
      contractId,
      method,
      networkPassphrase: config.networkPassphrase,
      rpcUrl: config.rpcUrl,
      server: server(config),
      parseResultXdr: (v: xdr.ScVal) => scValToNative(v) as T,
    },
  );
  const sim = tx.simulation;
  if (sim && rpc.Api.isSimulationError(sim)) throw new Error(cleanError(sim.error));
  return tx.result as T;
}

/**
 * Call a contract with the connected smart account as the authorizer
 * (passkey prompt), fee-sponsored through the relayer when configured.
 */
export async function invokeAsWallet(
  kit: SmartAccountKit,
  config: KiddoConfig,
  contractId: string,
  method: string,
  args: xdr.ScVal[],
): Promise<{ hash?: string }> {
  const tx = await contract.AssembledTransaction.buildWithOp(
    Operation.invokeContractFunction({ contract: contractId, function: method, args }),
    {
      contractId,
      method,
      networkPassphrase: config.networkPassphrase,
      rpcUrl: config.rpcUrl,
      server: server(config),
      parseResultXdr: (v: xdr.ScVal) => v,
    },
  );
  const sim = tx.simulation;
  if (sim && rpc.Api.isSimulationError(sim)) throw new Error(cleanError(sim.error));
  const result = await kit.signAndSubmit(tx);
  if (!result.success) throw new Error(cleanError(String(result.error ?? "Transaction failed")));
  return { hash: result.hash };
}

/** Pull the contract error out of a long simulation message. */
export function cleanError(message: string): string {
  const m = message.match(/Error\(Contract, #(\d+)\)/);
  if (m) return `Contract refused it (error #${m[1]})`;
  return message.split("\n")[0]!.slice(0, 200);
}

export const addr = (a: string) => new Address(a).toScVal();
export const i128 = (v: bigint) => nativeToScVal(v, { type: "i128" });
export const u64 = (v: bigint | number) => nativeToScVal(BigInt(v), { type: "u64" });
export const u32 = (v: number) => nativeToScVal(v, { type: "u32" });

export async function tokenBalance(config: KiddoConfig, owner: string): Promise<bigint> {
  return BigInt(await readContract<bigint>(config, config.tokenContract, "balance", [addr(owner)]));
}

export interface Transfer {
  id: string;
  ledger: number;
  at: Date;
  from: string;
  to: string;
  amount: bigint;
  txHash: string;
}

/**
 * Recent transfers of the family token that touch `owner`, newest first.
 * Uses RPC getEvents, which keeps about 7 days of history on testnet.
 */
export async function recentTransfers(config: KiddoConfig, owner: string): Promise<Transfer[]> {
  const s = server(config);
  const latest = await s.getLatestLedger();
  const startLedger = Math.max(latest.sequence - 17_280 * 6, 1);
  const sym = (name: string) => xdr.ScVal.scvSymbol(name).toXDR("base64");
  const filters: rpc.Api.EventFilter[] = [
    {
      type: "contract",
      contractIds: [config.tokenContract],
      topics: [[sym("transfer"), "**"], [sym("mint"), "**"]],
    },
  ];
  // RPC scans a limited ledger window per call, so follow the cursor
  // until it reaches the latest ledger (about a dozen pages for 6 days).
  let page = await s.getEvents({ startLedger, filters, limit: 500 });
  const events = [...page.events];
  for (let i = 0; i < 30; i++) {
    const cursorLedger = Number(BigInt(page.cursor.split("-")[0] ?? "0") >> 32n);
    if (cursorLedger >= page.latestLedger - 1) break;
    page = await s.getEvents({ cursor: page.cursor, filters, limit: 500 });
    events.push(...page.events);
  }
  return events
    .map((ev): Transfer | null => {
      const kind = scValToNative(ev.topic[0]!) as string;
      const parts = ev.topic.slice(1).map((t) => scValToNative(t) as unknown);
      const addrs = parts.filter(
        (p): p is string => typeof p === "string" && /^[GCM][A-Z2-7]{55}$/.test(p),
      );
      // transfer: [from, to, asset]; mint: [to, asset] or [admin, to, asset]
      const from = kind === "mint" ? "mint" : addrs[0];
      const to = kind === "mint" ? addrs[addrs.length - 1] : addrs[1];
      if (!from || !to || (from !== owner && to !== owner)) return null;
      const data = scValToNative(ev.value) as bigint | { amount: bigint };
      const amount = typeof data === "bigint" ? data : BigInt(data.amount);
      return {
        id: ev.id,
        ledger: ev.ledger,
        at: new Date(ev.ledgerClosedAt),
        from,
        to,
        amount,
        txHash: ev.txHash,
      };
    })
    .filter((t): t is Transfer => t !== null)
    .sort((a, b) => b.ledger - a.ledger);
}

// --- Kiddo contract calls --------------------------------------------------

export interface Plan {
  token: string;
  amount: bigint;
  period_secs: bigint;
  max_backlog: number;
  balance: bigint;
  last_claim: bigint;
  paused: boolean;
}

export async function getPlan(config: KiddoConfig, parent: string, teen: string): Promise<Plan | null> {
  try {
    return await readContract<Plan>(config, config.allowanceContract, "get_plan", [addr(parent), addr(teen)]);
  } catch (err) {
    if (String((err as Error).message).includes("#1")) return null; // PlanNotFound
    throw err;
  }
}

export async function getClaimable(config: KiddoConfig, parent: string, teen: string): Promise<bigint> {
  return BigInt(
    await readContract<bigint>(config, config.allowanceContract, "claimable", [addr(parent), addr(teen)]),
  );
}

export function createPlan(
  kit: SmartAccountKit,
  config: KiddoConfig,
  parent: string,
  teen: string,
  amount: bigint,
  periodSecs: number,
) {
  return invokeAsWallet(kit, config, config.allowanceContract, "create", [
    addr(parent),
    addr(teen),
    addr(config.tokenContract),
    i128(amount),
    u64(periodSecs),
    u32(4),
  ]);
}

export function fundPlan(kit: SmartAccountKit, config: KiddoConfig, parent: string, teen: string, amount: bigint) {
  return invokeAsWallet(kit, config, config.allowanceContract, "fund", [addr(parent), addr(teen), i128(amount)]);
}

export function claimAllowance(kit: SmartAccountKit, config: KiddoConfig, parent: string, teen: string) {
  return invokeAsWallet(kit, config, config.allowanceContract, "claim", [addr(parent), addr(teen)]);
}

export function dripDemoFunds(kit: SmartAccountKit, config: KiddoConfig, to: string) {
  if (!config.faucetContract) throw new Error("No faucet configured (VITE_FAUCET_CONTRACT).");
  return invokeAsWallet(kit, config, config.faucetContract, "drip", [addr(to)]);
}

/** Pay a shop from the connected wallet. Amount in base units. */
export async function pay(kit: SmartAccountKit, config: KiddoConfig, to: string, amount: bigint) {
  const decimals = 7;
  const result = await kit.transfer(config.tokenContract, to, Number(amount) / 10 ** decimals);
  if (!result.success) throw new Error(cleanError(String(result.error ?? "Payment failed")));
  return { hash: result.hash };
}
