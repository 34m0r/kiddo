import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { encodePaymentRequest } from "@kiddo/sdk";

const SHOP_ADDRESS = import.meta.env.VITE_SHOP_ADDRESS as string | undefined;
const TOKEN_CODE = (import.meta.env.VITE_TOKEN_CODE as string | undefined) ?? "EURK";

const ITEMS = [
  { name: "Cinema ticket", price: "9" },
  { name: "Bubble tea", price: "4.5" },
  { name: "Video game", price: "59" },
];

export function App() {
  const [item, setItem] = useState(ITEMS[0]!);
  const [qr, setQr] = useState<string>();
  const uri = SHOP_ADDRESS
    ? encodePaymentRequest({ destination: SHOP_ADDRESS, amount: item.price, assetCode: TOKEN_CODE })
    : undefined;

  useEffect(() => {
    if (uri) QRCode.toDataURL(uri, { width: 240, margin: 1 }).then(setQr);
  }, [uri]);

  return (
    <main>
      <h1>Sample shop</h1>
      <p className="muted">A stand-in merchant for the demo. The video game is over the default per-payment cap.</p>
      {ITEMS.map((i) => (
        <div className="card" key={i.name}>
          <button className={i === item ? "" : "secondary"} onClick={() => setItem(i)}>
            {i.name} · {i.price} {TOKEN_CODE}
          </button>
        </div>
      ))}
      <div className="card" style={{ textAlign: "center" }}>
        {uri ? (
          <>
            {qr && <img src={qr} alt="Payment QR code" />}
            <p><code style={{ wordBreak: "break-all", fontSize: 12 }}>{uri}</code></p>
          </>
        ) : (
          <p className="todo">Set VITE_SHOP_ADDRESS (pnpm deploy:testnet does this) to show a QR code.</p>
        )}
      </div>
    </main>
  );
}
