import { AnimatePresence, motion } from "motion/react";
import { Gift, LogOut, QrCode, ScanLine, Send } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import {
  claimAllowance,
  decodePaymentRequest,
  getClaimable,
  getPlan,
  pay,
  recentTransfers,
  toBaseUnits,
  tokenBalance,
  type KiddoConfig,
  type PaymentRequest,
} from "@kiddo/sdk";
import { ActivityList } from "../components/Activity.js";
import { Outcome } from "../components/Outcome.js";
import { Scanner } from "../components/Scanner.js";
import { WalletGate } from "../components/WalletGate.js";
import { Button, Card, CopyChip, Eyebrow, Field, Money } from "../components/ui.js";
import { getConfig, isAddress, short, toNumber, useLocal, usePoll, useWallet } from "../lib/kiddo.js";
import { useAction } from "../lib/useAction.js";

export function TeenPage() {
  const config = getConfig() as KiddoConfig;
  const w = useWallet(config, "teen");
  const [params] = useSearchParams();
  const [parent, setParent] = useLocal("kiddo.teen.parent");

  useEffect(() => {
    const p = params.get("parent");
    if (p && isAddress(p)) setParent(p);
  }, [params, setParent]);

  return (
    <main className="mx-auto max-w-md px-5 pt-14">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <Eyebrow>Teen</Eyebrow>
          <h1 className="mt-2 text-4xl font-medium tracking-tight">
            Your <span className="font-serif font-normal italic">money.</span>
          </h1>
        </div>
        {w.address && (
          <Button variant="ghost" onClick={w.disconnect} className="h-9 px-3">
            <LogOut className="size-4" />
          </Button>
        )}
      </header>
      {!w.address ? (
        <WalletGate
          ready={w.ready}
          create={w.create}
          connect={w.connect}
          title={
            <>
              Your own <span className="font-serif font-normal italic">wallet.</span>
            </>
          }
          subtitle="Opens with your fingerprint or face. Your parent sets the limits, you do the spending."
        />
      ) : (
        <Wallet config={config} kit={w.kit} teen={w.address} parent={parent} setParent={setParent} />
      )}
    </main>
  );
}

function Wallet({
  config,
  kit,
  teen,
  parent,
  setParent,
}: {
  config: KiddoConfig;
  kit: ReturnType<typeof useWallet>["kit"];
  teen: string;
  parent: string;
  setParent: (v: string) => void;
}) {
  const code = config.tokenCode;
  const [action, run, fail] = useAction();
  const [showQr, setShowQr] = useState(false);
  const [qr, setQr] = useState<string>();
  const [scan, setScan] = useState(false);
  const [link, setLink] = useState("");
  const [request, setRequest] = useState<PaymentRequest>();
  const [parentDraft, setParentDraft] = useState("");

  const [balance, , refreshBalance] = usePoll(() => tokenBalance(config, teen), 6000, [teen]);
  const [plan] = usePoll(parent ? () => getPlan(config, parent, teen) : undefined, 12000, [parent]);
  const [claimable, , refreshClaimable] = usePoll(
    parent ? () => getClaimable(config, parent, teen).catch(() => 0n) : undefined,
    10000,
    [parent],
  );
  const [transfers, , refreshTransfers] = usePoll(() => recentTransfers(config, teen), 12000, [teen]);
  const refresh = () => {
    refreshBalance();
    refreshClaimable();
    refreshTransfers();
  };

  useEffect(() => {
    QRCode.toDataURL(teen, { width: 220, margin: 1 }).then(setQr);
  }, [teen]);

  const names = useMemo(
    () => ({ ...(parent ? { [parent]: "Parent" } : {}), [config.allowanceContract]: "Pocket money", ...(config.shopAddress ? { [config.shopAddress]: "Sample shop" } : {}) }),
    [parent, config],
  );

  const readLink = (text: string) => {
    try {
      setRequest(decodePaymentRequest(text.trim()));
      setScan(false);
    } catch (err) {
      setRequest(undefined);
      fail((err as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden bg-ink text-paper">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[#3a3936] blur-3xl" />
        <div className="relative">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9b968f]">Balance</p>
          <div className="mt-3">
            <Money value={toNumber(balance)} code={code} className="text-paper" />
          </div>
          <div className="mt-6 flex items-center gap-2">
            <CopyChip value={teen} />
            <button
              onClick={() => setShowQr((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3a3936] px-3 py-1.5 text-xs text-[#b9b5af] hover:text-paper"
            >
              <QrCode className="size-3.5" /> {showQr ? "Hide" : "Show"} my code
            </button>
          </div>
          <AnimatePresence>
            {showQr && qr && (
              <motion.img
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 220 }}
                exit={{ opacity: 0, height: 0 }}
                src={qr}
                alt="Your wallet address"
                className="mt-4 rounded-2xl bg-white p-2"
              />
            )}
          </AnimatePresence>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Eyebrow>Pocket money</Eyebrow>
          {plan && <span className="text-xs text-muted">{toNumber(plan.amount).toFixed(2)} {code} / week</span>}
        </div>
        {!parent ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-muted">Show your code to your parent, then paste their wallet address (or open their invite link).</p>
            <Field label="Parent's wallet address" placeholder="C…" value={parentDraft} onChange={(e) => setParentDraft(e.target.value.trim())} />
            <Button onClick={() => setParent(parentDraft)} disabled={!isAddress(parentDraft)} className="w-full">
              Link parent
            </Button>
          </div>
        ) : !plan ? (
          <p className="mt-4 text-sm text-muted">Linked to {short(parent)}. Waiting for your parent to set up your pocket money.</p>
        ) : (
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <Money value={toNumber(claimable)} code={code} size="md" />
              <p className="mt-1 text-xs text-muted">ready to claim</p>
            </div>
            <Button
              onClick={() => run("claim", () => claimAllowance(kit, config, parent, teen), "Pocket money claimed.", refresh)}
              busy={action.busy === "claim"}
              disabled={!!action.busy || !claimable}
            >
              <Gift className="size-4" /> Claim
            </Button>
          </div>
        )}
      </Card>

      <Card>
        <Eyebrow>Pay a shop</Eyebrow>
        <div className="mt-4 space-y-3">
          {scan ? (
            <Scanner onResult={readLink} onClose={() => setScan(false)} />
          ) : request ? (
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
              <div className="rounded-2xl bg-paper p-4">
                <p className="text-xs text-muted">You're paying</p>
                <p className="mt-1 text-3xl font-medium tabular-nums">
                  {request.amount} <span className="font-serif text-lg italic text-muted">{request.assetCode}</span>
                </p>
                <p className="mt-1 text-sm text-muted">to {names[request.destination] ?? short(request.destination)}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="soft" onClick={() => setRequest(undefined)} className="flex-1">
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  busy={action.busy === "pay"}
                  disabled={!!action.busy || request.assetCode !== code}
                  onClick={() =>
                    run(
                      "pay",
                      () => pay(kit, config, request.destination, toBaseUnits(request.amount)),
                      `Paid ${request.amount} ${code}.`,
                      () => {
                        setRequest(undefined);
                        setLink("");
                        refresh();
                      },
                    )
                  }
                >
                  <Send className="size-4" /> Pay
                </Button>
              </div>
            </motion.div>
          ) : (
            <>
              <Button onClick={() => setScan(true)} className="w-full">
                <ScanLine className="size-4" /> Scan a QR code
              </Button>
              <div className="flex gap-2">
                <input
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="or paste a payment link"
                  className="h-11 flex-1 rounded-2xl border border-line bg-paper px-4 text-sm outline-none focus:border-ink"
                />
                <Button variant="soft" onClick={() => readLink(link)} disabled={!link}>
                  Review
                </Button>
              </div>
            </>
          )}
          <Outcome state={action} />
        </div>
      </Card>

      <Card>
        <Eyebrow>Activity</Eyebrow>
        <div className="mt-2">
          <ActivityList transfers={transfers ?? []} owner={teen} code={code} names={names} />
        </div>
      </Card>
    </div>
  );
}
