import { AnimatePresence } from "motion/react";
import type { ActionState } from "../lib/useAction.js";
import { Notice } from "./ui.js";

export function Outcome({ state }: { state: ActionState }) {
  return (
    <AnimatePresence mode="wait">
      {state.error && (
        <Notice key="e" tone="bad">
          {state.error}
        </Notice>
      )}
      {state.done && (
        <Notice key="d" tone="good">
          {state.done.text}{" "}
          {state.done.href && (
            <a className="underline underline-offset-2" href={state.done.href} target="_blank" rel="noreferrer">
              View transaction
            </a>
          )}
        </Notice>
      )}
    </AnimatePresence>
  );
}
