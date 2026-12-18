import { useCallback, useEffect, useRef, useState } from "react";
import { configFromEnv, createKit, createPasskeyWallet, ensureFeePayer, type KiddoConfig, type SmartAccountKit } from "@kiddo/sdk";


let cached: KiddoConfig | string | undefined;
/** The config, or the message to show when .env is incomplete. */
export function getConfig(): KiddoConfig | string {
  if (cached === undefined) {
    try {
      cached = configFromEnv(import.meta.env as Record<string, string | undefined>);
    } catch (err) {
      cached = (err as Error).message;
    }
  }
  return cached;
}

export type Role = "parent" | "teen";

/**
 * One Smart Account Kit per role, each with its own storage, so a single
 * browser can play parent and teen during a demo.
 */
let feePayer: Promise<string | undefined> | undefined;
function getFeePayer(config: KiddoConfig) {
  feePayer ??= config.relayerUrl ? Promise.resolve(undefined) : ensureFeePayer(config, localStorage);
  return feePayer;
}

export function useWallet(config: KiddoConfig, role: Role) {
  const [kit, setKit] = useState<SmartAccountKit>();
  const [address, setAddress] = useState<string>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let live = true;
    getFeePayer(config)
      .then(async (secret) => {
        const k = createKit(config, `kiddo-${role}`, secret);
        if (!live) return;
        setKit(k);
        const r = await k.connectWallet().catch(() => null);
        if (live) setAddress(r?.contractId);
      })
      .catch((err) => live && setError((err as Error).message))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [config, role]);

  const create = useCallback(async () => {
    if (!kit) throw new Error(error ?? "Wallet is still loading.");
    const r = await createPasskeyWallet(kit, role === "parent" ? "Parent" : "Teen");
    setAddress(r.contractId);
    return r.contractId;
  }, [kit, role, error]);

  const connect = useCallback(async () => {
    if (!kit) throw new Error(error ?? "Wallet is still loading.");
    const r = await kit.connectWallet({ prompt: true });
    setAddress(r?.contractId);
    return r?.contractId;
  }, [kit, error]);

  const disconnect = useCallback(async () => {
    await kit?.disconnect();
    setAddress(undefined);
  }, [kit]);

  return { kit: kit as SmartAccountKit, address: kit ? address : undefined, ready: ready && !!kit, error, create, connect, disconnect };
}

/** Poll an async value. Returns [value, error, refresh]. */
export function usePoll<T>(fn: (() => Promise<T>) | undefined, ms = 8000, deps: unknown[] = []) {
  const [value, setValue] = useState<T>();
  const [error, setError] = useState<string>();
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const refresh = useCallback(async () => {
    if (!fnRef.current) return;
    try {
      setValue(await fnRef.current());
      setError(undefined);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    if (!fn) return;
    refresh();
    const id = setInterval(refresh, ms);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(fn), ms, refresh, ...deps]);

  return [value, error, refresh] as const;
}

export function useLocal(key: string) {
  const [value, setValue] = useState<string>(() => localStorage.getItem(key) ?? "");
  const set = useCallback(
    (v: string) => {
      setValue(v);
      if (v) localStorage.setItem(key, v);
      else localStorage.removeItem(key);
    },
    [key],
  );
  return [value, set] as const;
}

export const short = (a?: string) => (a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "");
export const explorerTx = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const explorerContract = (id: string) => `https://stellar.expert/explorer/testnet/contract/${id}`;
export const isAddress = (s: string) => /^[GC][A-Z2-7]{55}$/.test(s.trim());

/** Base units (7 decimals) to a JS number for display. */
export const toNumber = (v: bigint | undefined) => (v === undefined ? 0 : Number(v) / 1e7);
