# AGENTS.md

Instructions for AI agents and judges running this repo.

## Setup

```bash
rustup target add wasm32v1-none
pnpm install
```

Needs Node 22.12+, pnpm 10, Rust stable, Stellar CLI 30.0.1.

## Commands

| Task | Command |
| --- | --- |
| Contract tests | `cargo test` |
| Build contracts to wasm | `stellar contract build` |
| SDK unit tests | `pnpm --filter @kiddo/sdk test` |
| Typecheck everything | `pnpm --filter @kiddo/sdk build && pnpm -r typecheck` |
| Deploy to testnet | `pnpm deploy:testnet` |
| Run the demo | `pnpm demo` |

## Conventions

- `teen-policy` depends on `stellar-accounts` 0.8, which is built on `soroban-sdk` 28, so that crate pins `soroban-sdk = "28.0.0"`. `allowance` uses 30.0.0. Contracts built with either run on Protocol 30.
- Amounts are in token base units (7 decimals). Use `toBaseUnits` / `fromBaseUnits` in the SDK.
- No secrets in the repo. Everything in `.env.example` is public.
- Run `cargo fmt` and `cargo clippy --all-targets -- -D warnings` before committing; CI checks both.
