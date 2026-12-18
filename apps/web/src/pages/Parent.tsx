import { CalendarClock, Landmark, Link2, LogOut, Plus, Send, ShieldCheck, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import {
  createPlan,
  dripDemoFunds,
  fundPlan,
  getPlan,
  pay,
  recentTransfers,
  toBaseUnits,
  tokenBalance,
  type KiddoConfig,
} from "@kiddo/sdk";
import { ActivityList, SpendChart } from "../components/Activity.js";
import { Outcome } from "../components/Outcome.js";
import { WalletGate } from "../components/WalletGate.js";
import { Button, Card, CopyChip, Eyebrow, Field, Money, Soon } from "../components/ui.js";
import { getConfig, isAddress, toNumber, useLocal, usePoll, useWallet } from "../lib/kiddo.js";
import { useAction } from "../lib/useAction.js";

function nextPayout(lastClaim: bigint, period: bigint) {
  const due = Number(lastClaim + period) * 1000;
  const ms = due - Date.now();
  if (ms <= 0) return "Ready to claim";
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return days > 0 ? `in ${days}d ${hours}h` : `in ${hours}h`;
}

export function ParentPage() {
  const config = getConfig() as KiddoConfig;
  const w = useWallet(config, "parent");
  const code = config.tokenCode;

  return (
    <main className="mx-auto max-w-5xl px-6 pt-16">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Parent</Eyebrow>
          <h1 className="mt-2 text-5xl font-medium tracking-tight">
            Your family, <span className="font-serif font-normal italic">calmly.</span>
          </h1>
        </div>
        {w.address && (
          <div className="flex items-center gap-2">
            <CopyChip value={w.address} />
            <Button variant="ghost" onClick={w.disconnect} className="h-9 px-3">
              <LogOut className="size-4" />
            </Button>
          </div>
        )}
      </header>

      {!w.address ? (
        <WalletGate
          ready={w.ready}
          create={w.create}
          connect={w.connect}
          title={
            <>
              Start with <span className="font-serif font-normal italic">your</span> wallet.
            </>
          }
          subtitle="It lives on Stellar and opens with your face or fingerprint. No password, no seed phrase, no fees."
        />
      ) : (
        <Dashboard config={config} kit={w.kit} parent={w.address} code={code} />
      )}
    </main>
  );
}

function Dashboard({
  config,
  kit,
  parent,
  code,
}: {
  config: KiddoConfig;
  kit: ReturnType<typeof useWallet>["kit"];
  parent: string;
  code: string;
}) {
  const [teen, setTeen] = useLocal("kiddo.parent.teen");
  const [teenDraft, setTeenDraft] = useState(teen);
  const [weekly, setWeekly] = useState("5");
  const [fundAmount, setFundAmount] = useState("10");
  const [sendAmount, setSendAmount] = useState("5");
  const [action, run] = useAction();

  const [balance, , refreshBalance] = usePoll(() => tokenBalance(config, parent), 8000, [parent]);
  const [plan, , refreshPlan] = usePoll(teen ? () => getPlan(config, parent, teen) : undefined, 10000, [teen]);
  const [teenBalance] = usePoll(teen ? () => tokenBalance(config, teen) : undefined, 8000, [teen]);
  const [teenTransfers] = usePoll(teen ? () => recentTransfers(config, teen) : undefined, 15000, [teen]);

  const refreshAll = () => {
    refreshBalance();
    refreshPlan();
  };
  const inviteLink = useMemo(() => `${location.origin}/teen?parent=${parent}`, [parent]);
  const names = useMemo(
    () => ({ [parent]: "You", [config.allowanceContract]: "Allowance", ...(config.shopAddress ? { [config.shopAddress]: "Sample shop" } : {}) }),
    [parent, config],
  );

  return (
    <div className="grid gap-5 md:grid-cols-[1.1fr_1fr]">
      {(action.error || action.done) && (
        <div className="md:col-span-2">
          <Outcome state={action} />
        </div>
      )}
      <Card>
        <Eyebrow>Your balance</Eyebrow>
        <div className="mt-4">
          <Money value={toNumber(balance)} code={code} />
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <Button
            onClick={() =>
              run("drip", () => dripDemoFunds(kit, config, parent), `Added demo ${code} to your wallet.`, refreshAll)
            }
            busy={action.busy === "drip"}
            disabled={!!action.busy}
          >
            <Sparkles className="size-4" /> Add demo money
          </Button>
          <Button variant="soft" disabled title="SEP-24 bank top-up">
            <Landmark className="size-4" /> From my bank
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted">
          Demo top-up from the testnet faucet. Bank transfers through a Stellar anchor are next.{" "}
          <Soon>SEP-24 soon</Soon>
        </p>
      </Card>

      <Card>
        <Eyebrow>Your teen</Eyebrow>
        {!teen ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-muted">
              Ask your teen to open the Teen tab and create their wallet. Then paste their wallet address here, or send
              them this link first.
            </p>
            <CopyChip value={inviteLink} label="Copy invite link" />
            <Field
              label="Teen's wallet address"
              placeholder="C…"
              value={teenDraft}
              onChange={(e) => setTeenDraft(e.target.value.trim())}
            />
            <Button onClick={() => setTeen(teenDraft)} disabled={!isAddress(teenDraft) || teenDraft === parent}>
              <Link2 className="size-4" /> Link teen
            </Button>
          </div>
        ) : (
          <div className="mt-4">
            <Money value={toNumber(teenBalance)} code={code} size="md" />
            <div className="mt-4 flex items-end gap-2">
              <Field label="Send now" value={sendAmount} inputMode="decimal" onChange={(e) => setSendAmount(e.target.value)} />
              <Button
                variant="soft"
                onClick={() =>
                  run("send", () => pay(kit, config, teen, toBaseUnits(sendAmount)), `Sent ${sendAmount} ${code} to your teen.`, refreshAll)
                }
                busy={action.busy === "send"}
                disabled={!!action.busy}
              >
                <Send className="size-4" />
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyChip value={teen} />
              <CopyChip value={inviteLink} label="Teen app link" />
              <button className="text-xs text-muted underline-offset-2 hover:underline" onClick={() => setTeen("")}>
                Unlink
              </button>
            </div>
          </div>
        )}
      </Card>

      {teen && (
        <Card className="md:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <Eyebrow>Weekly pocket money</Eyebrow>
              {plan ? (
                <>
                  <div className="mt-4 flex items-baseline gap-3">
                    <Money value={toNumber(plan.amount)} code={code} size="md" />
                    <span className="text-muted">per week</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-6 text-sm">
                    <span className="flex items-center gap-2 text-muted">
                      <CalendarClock className="size-4" /> Next payout {nextPayout(plan.last_claim, plan.period_secs)}
                    </span>
                    <span className="text-muted">
                      Held in the plan: <b className="font-medium text-ink">{toNumber(plan.balance).toFixed(2)} {code}</b>
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-4 max-w-sm text-sm text-muted">
                  No plan yet. Set an amount and your teen can claim it every week, straight from the contract.
                </p>
              )}
            </div>

            {plan ? (
              <div className="flex w-full max-w-xs items-end gap-2">
                <Field label="Add to the plan" value={fundAmount} inputMode="decimal" onChange={(e) => setFundAmount(e.target.value)} />
                <Button
                  onClick={() =>
                    run(
                      "fund",
                      () => fundPlan(kit, config, parent, teen, toBaseUnits(fundAmount)),
                      `Moved ${fundAmount} ${code} into the plan.`,
                      refreshAll,
                    )
                  }
                  busy={action.busy === "fund"}
                  disabled={!!action.busy}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex w-full max-w-xs items-end gap-2">
                <Field label={`Per week (${code})`} value={weekly} inputMode="decimal" onChange={(e) => setWeekly(e.target.value)} />
                <Button
                  onClick={() =>
                    run(
                      "plan",
                      () => createPlan(kit, config, parent, teen, toBaseUnits(weekly), 604_800),
                      `Plan created: ${weekly} ${code} a week. Add money to it next.`,
                      refreshAll,
                    )
                  }
                  busy={action.busy === "plan"}
                  disabled={!!action.busy}
                >
                  Create
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {teen && (
        <>
          <Card>
            <div className="flex items-center justify-between">
              <Eyebrow>Spending this week</Eyebrow>
            </div>
            <div className="mt-4">
              <SpendChart transfers={teenTransfers ?? []} owner={teen} code={code} />
            </div>
            <div className="mt-2">
              <ActivityList transfers={teenTransfers ?? []} owner={teen} code={code} names={names} />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <Eyebrow>Rules</Eyebrow>
              <Soon>On-chain Dec 21</Soon>
            </div>
            <ul className="mt-5 space-y-4">
              {[
                ["Most per payment", `20 ${code}`],
                ["Most per day", `30 ${code}`],
                ["Blocked", "Gambling, crypto exchanges"],
                ["Above the limits", "Asks you to co-sign"],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center justify-between border-b border-line pb-3 text-sm last:border-0">
                  <span className="text-muted">{k}</span>
                  <span>{v}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-start gap-2 text-xs text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" />
              The teen-policy contract that enforces these is deployed and tested. Attaching it to your teen's wallet is
              the next step.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
