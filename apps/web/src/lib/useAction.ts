import { useCallback, useState } from "react";
import { explorerTx } from "./kiddo.js";

export interface ActionState {
  busy?: string;
  error?: string;
  done?: { text: string; href?: string };
}

/** Runs one on-chain action at a time and keeps its outcome for display. */
export function useAction() {
  const [state, setState] = useState<ActionState>({});
  const run = useCallback(
    async (key: string, fn: () => Promise<{ hash?: string } | void>, doneText: string, after?: () => void) => {
      setState({ busy: key });
      try {
        const r = await fn();
        const hash = r && "hash" in r ? r.hash : undefined;
        setState({ done: { text: doneText, href: hash ? explorerTx(hash) : undefined } });
        after?.();
      } catch (err) {
        setState({ error: (err as Error).message });
      }
    },
    [],
  );
  const fail = useCallback((message: string) => setState({ error: message }), []);
  return [state, run, fail] as const;
}
