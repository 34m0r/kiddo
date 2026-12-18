import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { encodePaymentRequest } from "@kiddo/sdk";

const SHOP_ADDRESS = import.meta.env.VITE_SHOP_ADDRESS as string | undefined;
const TOKEN_CODE = (import.meta.env.VITE_TOKEN_CODE as string | undefined) ?? "EURK";

const ITEMS = [
  { name: "Cinema ticket", price: "9", note: "Within the limits" },
  { name: "Bubble tea", price: "4.5", note: "Within the limits" },
  { name: "Video game", price: "59", note: "Over the per-payment cap" },
];

export function App() {
  const [item, setItem] = useState(ITEMS[0]!);
  const [qr, setQr] = useState<string>();
  const uri = SHOP_ADDRESS
    ? encodePaymentRequest({ destination: SHOP_ADDRESS, amount: item.price, assetCode: TOKEN_CODE })
    : undefined;

  useEffect(() => {
    if (uri) QRCode.toDataURL(uri, { width: 320, margin: 1 }).then(setQr);
  }, [uri]);

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-6 py-16 md:grid-cols-2">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Sample shop · Kiddo demo</p>
        <h1 className="mt-3 text-5xl font-medium tracking-tight">
          The corner <span className="font-serif italic font-normal">shop.</span>
        </h1>
        <p className="mt-4 text-muted">Pick something, then scan the code with the Kiddo teen app.</p>
        <ul className="mt-8 space-y-2">
          {ITEMS.map((i) => (
            <li key={i.name}>
              <button
                onClick={() => setItem(i)}
                className={`flex w-full items-center justify-between rounded-2xl border px-5 py-4 text-left transition ${
                  i === item ? "border-ink bg-white" : "border-line hover:bg-white"
                }`}
              >
                <span>
                  <span className="block font-medium">{i.name}</span>
                  <span className="block text-xs text-muted">{i.note}</span>
                </span>
                <span className="tabular-nums">
                  {i.price} <span className="font-serif italic text-muted">{TOKEN_CODE}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-[2rem] border border-line bg-white p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
        {uri ? (
          <>
            <AnimatePresence mode="wait">
              {qr && (
                <motion.img
                  key={uri}
                  src={qr}
                  alt="Payment QR code"
                  className="mx-auto w-64"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                />
              )}
            </AnimatePresence>
            <p className="mt-6 text-3xl font-medium tabular-nums">
              {item.price} <span className="font-serif text-xl italic text-muted">{TOKEN_CODE}</span>
            </p>
            <button
              onClick={() => navigator.clipboard.writeText(uri)}
              className="mt-4 rounded-full bg-[#f1efec] px-4 py-2 text-xs text-muted hover:text-ink"
            >
              Copy payment link
            </button>
          </>
        ) : (
          <p className="text-muted">Set VITE_SHOP_ADDRESS (pnpm deploy:testnet does this) to show a QR code.</p>
        )}
      </div>
    </main>
  );
}
