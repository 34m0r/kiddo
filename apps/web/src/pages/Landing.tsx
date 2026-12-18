import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { Aurora, Blob } from "../components/Aurora.js";
import { Eyebrow } from "../components/ui.js";
import { explorerContract, getConfig, short } from "../lib/kiddo.js";
import type { KiddoConfig } from "@kiddo/sdk";

const ease = [0.22, 1, 0.36, 1] as const;

const words = ["Pocket", "money,"];

const features = [
  {
    title: "Rules that hold",
    body: "Daily limits, a cap per payment and blocked shops live in a smart contract, not in an app setting a teen can flip.",
  },
  {
    title: "Family, anywhere",
    body: "Grandma tops up €20 from her bank in Lyon or Casablanca. The anchor turns it into digital euros in seconds.",
  },
  {
    title: "No seed phrase",
    body: "Everyone signs with Face ID or a fingerprint. Fees are sponsored, so nobody ever needs to buy crypto.",
  },
];

const steps = [
  ["01", "Parent creates a wallet", "One passkey, no password, no seed phrase."],
  ["02", "Teen gets their own", "Their phone, their passkey, their money."],
  ["03", "Set the allowance", "Weekly pocket money, claimed by the teen when it's due."],
  ["04", "Spend within the rules", "Over the limit? The contract asks a parent to co-sign."],
];

export function Landing() {
  const config = getConfig() as KiddoConfig;
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Aurora />
        <div className="relative mx-auto flex min-h-[88vh] max-w-5xl flex-col items-center justify-center px-6 pt-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease }}
          >
            <Eyebrow>Built on Stellar · Testnet</Eyebrow>
          </motion.div>
          <h1 className="mt-6 text-[clamp(3rem,9vw,7.5rem)] font-medium leading-[0.92] tracking-[-0.04em]">
            {words.map((w, i) => (
              <motion.span
                key={w}
                className="mr-[0.22em] inline-block"
                initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.15 + i * 0.12, duration: 0.9, ease }}
              >
                {w}
              </motion.span>
            ))}
            <br />
            <motion.span
              className="font-serif font-normal italic tracking-[-0.02em]"
              initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.45, duration: 0.9, ease }}
            >
              with rules.
            </motion.span>
          </h1>
          <motion.p
            className="mt-8 max-w-xl text-lg text-muted"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.8 }}
          >
            A real wallet for teens. Parents set the limits, a smart contract enforces them, and family anywhere tops up
            from their bank.
          </motion.p>
          <motion.div
            className="mt-10 flex flex-wrap justify-center gap-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.7, ease }}
          >
            <Link
              to="/parent"
              className="inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-medium text-paper transition hover:bg-black"
            >
              I'm a parent
            </Link>
            <Link
              to="/teen"
              className="inline-flex h-12 items-center rounded-full border border-line bg-white/70 px-6 text-sm font-medium backdrop-blur transition hover:bg-white"
            >
              I'm a teen
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {features.map((f, i) => (
            <motion.article
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: i * 0.08, duration: 0.7, ease }}
              whileHover={{ y: -4 }}
              className="group relative h-80 overflow-hidden rounded-3xl bg-[#1a1a19] p-6 text-paper"
            >
              <Blob seed={i} className="absolute -right-10 -top-6 size-64 opacity-90 transition duration-700 group-hover:scale-110" />
              <div className="absolute inset-x-6 bottom-6">
                <h3 className="text-2xl font-medium tracking-tight">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#b9b5af]">{f.body}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-32 max-w-5xl px-6">
        <Eyebrow>How it works</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-4xl font-medium tracking-tight md:text-5xl">
          Four steps, <span className="font-serif italic font-normal">no bank card.</span>
        </h2>
        <ol className="mt-12 divide-y divide-line border-y border-line">
          {steps.map(([n, t, d], i) => (
            <motion.li
              key={n}
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.6, ease }}
              className="grid grid-cols-[3rem_1fr] items-baseline gap-4 py-6 md:grid-cols-[4rem_1fr_1.2fr]"
            >
              <span className="font-mono text-xs text-muted">{n}</span>
              <span className="text-xl font-medium tracking-tight">{t}</span>
              <span className="col-start-2 text-muted md:col-start-3">{d}</span>
            </motion.li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-32 max-w-5xl px-6">
        <div className="rounded-3xl border border-line bg-card p-8 md:p-10">
          <Eyebrow>Verifiable on-chain</Eyebrow>
          <h2 className="mt-3 text-3xl font-medium tracking-tight">Live on Stellar testnet.</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              ["Allowance contract", config.allowanceContract],
              ["Teen policy contract", config.teenPolicyContract],
              ["Demo euro token", config.tokenContract],
              ["Demo faucet", config.faucetContract],
            ]
              .filter((r): r is [string, string] => Boolean(r[1]))
              .map(([label, id]) => (
                <a
                  key={id}
                  href={explorerContract(id)}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-2xl bg-paper px-4 py-3 transition hover:bg-[#f1efec]"
                >
                  <span className="text-sm">{label}</span>
                  <span className="flex items-center gap-1 font-mono text-xs text-muted group-hover:text-ink">
                    {short(id)} <ArrowUpRight className="size-3.5" />
                  </span>
                </a>
              ))}
          </div>
        </div>
        <p className="mt-16 text-center font-serif text-2xl italic text-muted">Made for Stellar Hacks: Full Orbit.</p>
      </section>
    </>
  );
}
