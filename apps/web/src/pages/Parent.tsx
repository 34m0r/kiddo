import { useMemo, useState } from "react";
import { createKit, createPasskeyWallet, type KiddoConfig } from "@kiddo/sdk";

export function ParentPage({ config }: { config: KiddoConfig }) {
  const kit = useMemo(() => createKit(config, "kiddo-parent"), [config]);
  const [wallet, setWallet] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function create() {
    setBusy(true);
    setError(undefined);
    try {
      const w = await createPasskeyWallet(kit, "parent");
      setWallet(w.contractId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Parent</h1>
      <div className="card">
        {wallet ? (
          <p>Your wallet: <code>{wallet}</code></p>
        ) : (
          <button onClick={create} disabled={busy}>{busy ? "Creating…" : "Create my wallet with a passkey"}</button>
        )}
        {error && <p className="todo">{error}</p>}
      </div>

      <div className="card">
        <h3>Rules for your teen</h3>
        <label>Weekly allowance ({config.tokenCode})</label>
        <input defaultValue="10" inputMode="decimal" />
        <label>Most per payment</label>
        <input defaultValue="20" inputMode="decimal" />
        <label>Most per day</label>
        <input defaultValue="30" inputMode="decimal" />
        <p className="todo">Saving these rules on-chain lands on Dec 21 (teen-policy install and allowance plan).</p>
      </div>

      <div className="card">
        <h3>Waiting for your approval</h3>
        <p className="todo">Blocked payments show up here for a passkey co-sign (Dec 24).</p>
      </div>
    </>
  );
}
