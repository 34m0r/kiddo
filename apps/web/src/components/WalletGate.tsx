import { Fingerprint } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button, Card, Eyebrow, Notice } from "./ui.js";
import { Blob } from "./Aurora.js";

/** Shown until the role has a wallet on this device. */
export function WalletGate({
  title,
  subtitle,
  create,
  connect,
  ready,
  children,
}: {
  title: ReactNode;
  subtitle: string;
  create: () => Promise<unknown>;
  connect: () => Promise<unknown>;
  ready: boolean;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState<"create" | "connect">();
  const [error, setError] = useState<string>();
  const run = (kind: "create" | "connect", fn: () => Promise<unknown>) => async () => {
    setBusy(kind);
    setError(undefined);
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(undefined);
    }
  };
  return (
    <Card className="relative overflow-hidden p-8 md:p-10">
      <Blob seed={1} className="pointer-events-none absolute -right-16 -top-16 size-72 opacity-60" />
      <div className="relative max-w-md">
        <Eyebrow>Passkey wallet</Eyebrow>
        <h2 className="mt-3 text-4xl font-medium tracking-tight">{title}</h2>
        <p className="mt-3 text-muted">{subtitle}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={run("create", create)} busy={busy === "create"} disabled={!ready || !!busy}>
            <Fingerprint className="size-4" /> Create with a passkey
          </Button>
          <Button variant="soft" onClick={run("connect", connect)} busy={busy === "connect"} disabled={!ready || !!busy}>
            I already have one
          </Button>
        </div>
        {busy === "create" && (
          <p className="mt-4 text-xs text-muted">Creating your passkey and deploying your wallet. This takes about 10 seconds.</p>
        )}
        {error && (
          <div className="mt-4">
            <Notice tone="bad">{error}</Notice>
          </div>
        )}
        {children}
      </div>
    </Card>
  );
}
