# Architecture

## Accounts and rules

Each teen has an OpenZeppelin smart account (stellar-accounts 0.8) with:

| Rule | Context | Signers | Policies |
| --- | --- | --- | --- |
| teen alone | `CallContract(token)` | teen passkey | `teen-policy` |
| teen + parent | `Default` | teen passkey, parent passkey | none (all signers required) |

Because the teen-alone rule only covers the token contract, the teen cannot call `teen-policy.update` or change the account's rules alone: those calls fall under the Default rule, which needs the parent.

## teen-policy

Implements the `stellar_accounts::policies::Policy` trait (`install`, `enforce`, `uninstall`). State is keyed by `(smart_account, context_rule_id)`, so one deployment serves every family.

`enforce` accepts only `transfer(from, to, amount)` calls and refuses when:

- `to` is on the blocked list (`MerchantBlocked`),
- `amount > per_payment_cap` (`OverPaymentCap`),
- spending in the current window would exceed `period_cap` (`OverPeriodCap`).

The window is fixed-length in ledgers and resets on the first payment after it ends.

## allowance

Plans are keyed by `(parent, teen)`. The parent `create`s and `fund`s a plan; the teen `claim`s whatever has accrued, computed from the ledger timestamp. Unclaimed periods pile up to `max_backlog`. Pausing stops accrual.

## Top-ups (SEP-24)

The anchor's `stellar.toml` tells us whether it supports contract-account auth (`WEB_AUTH_FOR_CONTRACTS_ENDPOINT`, SEP-45). If yes, the teen's smart account receives the deposit directly. If not, the family member authenticates with a classic testnet account and the app forwards the funds to the teen's wallet.

## Open questions

- Does the SDF test anchor support SEP-45 on testnet? Check on Dec 26.
- Approval UX: the parent needs to see a refused payment. Plan: the teen app stores the unsigned transaction and shares a link; the parent signs with the teen + parent rule.
