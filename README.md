# Kiddo

**Pocket money for teens on Stellar.** Parents set the rules, a smart contract enforces them, and family anywhere can top up from their bank in euros or dollars.

Built for [Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) (Dec 2026).

> **Status: work in progress.** This is the project skeleton. The contracts are written and tested; the apps are wired to the SDK but most flows are still stubs. See [What works today](#what-works-today) for the honest list.

## Who it's for

- **Parents of 10 to 17 year olds** who want to give their teen a real wallet without handing over control. Teen debit apps cost about $5 to $15 a month and exist in only a few countries.
- **Family abroad** (grandparents, aunts, uncles) who want to send €20 without remittance fees or touching crypto.
- **Teens**, who get to pay shops from their phone with a passkey, no seed phrase and no fees.

## How it works

1. The parent signs up with a passkey and creates the teen's wallet: an [OpenZeppelin smart account](https://github.com/stellar/smart-account-kit) with two context rules.
   - **Teen alone:** the teen's passkey can move the family token, but every transfer must pass the **teen-policy** contract (per-payment cap, daily cap, blocked merchants).
   - **Teen + parent:** anything the policy refuses can still go through if the parent co-signs with their own passkey.
2. The **allowance** contract pays weekly pocket money. The teen claims what has accrued; there is no server or cron job.
3. Family tops up through a **SEP-24 anchor**: they pay by bank transfer and the anchor delivers EURC or USDC to the teen's wallet.
4. Fees are sponsored through the OpenZeppelin Relayer, so nobody needs XLM.

See [docs/architecture.md](docs/architecture.md) for the details.

## Stellar features used

| Feature | Where |
| --- | --- |
| Smart accounts (OpenZeppelin `stellar-accounts` 0.8, Smart Account Kit) | Teen and parent wallets, two signer rules |
| Custom policy contract | `contracts/teen-policy` |
| Passkeys (WebAuthn signers) | Sign-in and signing, no seed phrases |
| Sponsored fees (OpenZeppelin Relayer) | Every app transaction |
| SEP-24 anchors (SEP-45 where supported) | Bank top-ups |
| Stellar Asset Contracts | The family token |

## Repository layout

```
contracts/
  allowance/      weekly pocket money: parent funds, teen claims per period
  teen-policy/    smart-account policy: per-payment cap, period cap, blocked merchants
packages/
  sdk/            config, Smart Account Kit helpers, contract readers, payment links, anchor helpers
apps/
  web/            parent and teen views (mobile-first)
  shop/           sample merchant page that shows a payment QR code
scripts/
  deploy-testnet.sh   deploys contracts + demo token, writes .env.local
```

## How to run

**Requirements:** Node 22.12 or later, pnpm 10, Rust (stable) with the `wasm32v1-none` target, [Stellar CLI](https://developers.stellar.org/docs/tools/cli) 30.0.1.

```bash
rustup target add wasm32v1-none
pnpm install

# Contracts: test and build
pnpm contracts:test
pnpm contracts:build

# Deploy to testnet (creates funded testnet keys, writes .env.local)
pnpm deploy:testnet

# Start the parent/teen app (http://localhost:5173) and the sample shop (http://localhost:5174)
pnpm demo
```

**Environment variables:** all are public and listed in [.env.example](.env.example). `pnpm deploy:testnet` writes `.env.local` with the contract IDs. No secrets are needed: testnet keys live in the Stellar CLI's own key store, never in this repo.

## Testnet deployment

| Contract | ID |
| --- | --- |
| allowance | [`CDSTM5DNSEL5J4JX5EI3SLKPUFZWORSTACKTXMRBWUZPG4HXIOVAJJKE`](https://stellar.expert/explorer/testnet/contract/CDSTM5DNSEL5J4JX5EI3SLKPUFZWORSTACKTXMRBWUZPG4HXIOVAJJKE) |
| teen-policy | [`CCJMVY7FOHY6PRRX6JWB7GSXYE6FX3E5OFONIRKARQCU4L4FF2ALURKP`](https://stellar.expert/explorer/testnet/contract/CCJMVY7FOHY6PRRX6JWB7GSXYE6FX3E5OFONIRKARQCU4L4FF2ALURKP) |
| demo token (EURK) | [`CDKUIZQJIAMPSKP7ZBFFH2XKIIANCC3APOWROVFLK4QZAXAAEK3WNJEC`](https://stellar.expert/explorer/testnet/contract/CDKUIZQJIAMPSKP7ZBFFH2XKIIANCC3APOWROVFLK4QZAXAAEK3WNJEC) |

Transactions so far (full list in [deployments/testnet.json](deployments/testnet.json)):

| Step | Transaction |
| --- | --- |
| Create a weekly plan (5 EURK/week) | [`aaf7d750…`](https://stellar.expert/explorer/testnet/tx/aaf7d750a56a2050031037c75223780ad133b807c23aaf5df761354ac3a8ac83) |
| Parent funds the plan (20 EURK) | [`a38bdbd7…`](https://stellar.expert/explorer/testnet/tx/a38bdbd72f265c17ecaac5a70c9bf53c84a6758e1b91b113061870b6aa8f7a06) |

## What works today

| Part | State |
| --- | --- |
| `teen-policy` contract | Written, 8 unit tests passing |
| `allowance` contract | Written, 8 unit tests passing |
| Passkey wallet creation | Wired to Smart Account Kit, not yet tried on testnet |
| Installing the two teen rules | Not started (`installTeenRules` stub) |
| Scan-to-pay | Payment links encode/decode; QR scanning and sending not started |
| Parent approvals | Not started |
| Bank top-up (SEP-24) | `stellar.toml` reader only |
| Testnet deployment | Both contracts and the demo token deployed; allowance create and fund tried on testnet |

**Mocked or limited, by design:** a demo token (EURK) stands in for EURC on testnet; the shop is a sample page, not a real merchant network; the SDF test anchor stands in for a real bank on-ramp. Smart Account Kit is unaudited, so Kiddo is testnet-only.

## License

Apache-2.0
