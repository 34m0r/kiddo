import { useState } from "react";
import { decodePaymentRequest, type KiddoConfig, type PaymentRequest } from "@kiddo/sdk";

export function TeenPage({ config }: { config: KiddoConfig }) {
  const [uri, setUri] = useState("");
  const [request, setRequest] = useState<PaymentRequest>();
  const [error, setError] = useState<string>();

  function read() {
    try {
      setRequest(decodePaymentRequest(uri.trim()));
      setError(undefined);
    } catch (err) {
      setRequest(undefined);
      setError((err as Error).message);
    }
  }

  return (
    <>
      <h1>Teen</h1>
      <div className="card">
        <div className="muted">Balance</div>
        <div className="balance">— {config.tokenCode}</div>
        <p className="todo">Live balance and "claim my allowance" land on Dec 22.</p>
      </div>

      <div className="card">
        <h3>Pay a shop</h3>
        <label>Paste the shop's payment link (QR scanning comes next)</label>
        <input value={uri} onChange={(e) => setUri(e.target.value)} placeholder="web+stellar:pay?…" />
        <button onClick={read} style={{ marginTop: 8 }}>Review payment</button>
        {request && (
          <p>
            Pay <b>{request.amount} {request.assetCode}</b> to <code>{request.destination.slice(0, 8)}…</code>
          </p>
        )}
        {error && <p className="todo">{error}</p>}
      </div>
    </>
  );
}
