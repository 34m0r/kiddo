//! # Teen policy
//!
//! A policy contract for OpenZeppelin smart accounts on Stellar. It is
//! attached to the context rule that lets a teen sign alone, and it decides
//! whether a token `transfer` the teen signed may go through:
//!
//! - the amount is at most `per_payment_cap`,
//! - the recipient is not on the parent's blocked list,
//! - the total spent in the current window stays at most `period_cap`.
//!
//! Anything it refuses fails authorization. The app then asks the parent to
//! co-sign, which goes through a second context rule (teen + parent) that
//! does not carry this policy.
//!
//! One deployed instance serves many smart accounts: all state is keyed by
//! `(smart_account, context_rule_id)`.
#![no_std]

use soroban_sdk::{
    auth::{Context, ContractContext},
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error,
    symbol_short, Address, Env, TryFromVal, Vec,
};
use stellar_accounts::{
    policies::Policy,
    smart_account::{ContextRule, ContextRuleType, Signer},
};

const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_EXTEND: u32 = 30 * DAY_IN_LEDGERS;
const TTL_THRESHOLD: u32 = TTL_EXTEND - DAY_IN_LEDGERS;
/// Upper bound on blocked merchants per account, to keep `enforce` cheap.
pub const MAX_BLOCKED: u32 = 50;

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum TeenPolicyError {
    NotInstalled = 1,
    AlreadyInstalled = 2,
    InvalidParams = 3,
    OnlyCallContract = 4,
    NotATransfer = 5,
    NegativeAmount = 6,
    OverPaymentCap = 7,
    OverPeriodCap = 8,
    MerchantBlocked = 9,
    NoSigners = 10,
    TooManyBlocked = 11,
}

/// Installation parameters, set by the parent when the rule is created.
#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct TeenPolicyParams {
    /// Largest single payment the teen may make alone, in token base units.
    pub per_payment_cap: i128,
    /// Most the teen may spend alone per window, in token base units.
    pub period_cap: i128,
    /// Window length in ledgers (17,280 is about one day).
    pub period_ledgers: u32,
    /// Recipients the teen may never pay alone.
    pub blocked: Vec<Address>,
}

/// Stored state for one `(smart_account, context_rule_id)`.
#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct TeenPolicyState {
    pub params: TeenPolicyParams,
    /// Ledger at which the current window started.
    pub window_start: u32,
    /// Amount spent in the current window.
    pub spent_in_window: i128,
}

#[contracttype]
enum StorageKey {
    State(Address, u32),
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct PaymentAllowed {
    #[topic]
    pub smart_account: Address,
    pub context_rule_id: u32,
    pub to: Address,
    pub amount: i128,
    pub spent_in_window: i128,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct PolicyInstalled {
    #[topic]
    pub smart_account: Address,
    pub context_rule_id: u32,
    pub params: TeenPolicyParams,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct PolicyUpdated {
    #[topic]
    pub smart_account: Address,
    pub context_rule_id: u32,
    pub params: TeenPolicyParams,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct PolicyUninstalled {
    #[topic]
    pub smart_account: Address,
    pub context_rule_id: u32,
}

#[contract]
pub struct TeenPolicy;

fn key(smart_account: &Address, rule_id: u32) -> StorageKey {
    StorageKey::State(smart_account.clone(), rule_id)
}

fn validate(e: &Env, p: &TeenPolicyParams) {
    if p.per_payment_cap <= 0 || p.period_cap <= 0 || p.period_ledgers == 0 {
        panic_with_error!(e, TeenPolicyError::InvalidParams)
    }
    if p.per_payment_cap > p.period_cap {
        panic_with_error!(e, TeenPolicyError::InvalidParams)
    }
    if p.blocked.len() > MAX_BLOCKED {
        panic_with_error!(e, TeenPolicyError::TooManyBlocked)
    }
}

fn load(e: &Env, smart_account: &Address, rule_id: u32) -> TeenPolicyState {
    let k = key(smart_account, rule_id);
    let state: TeenPolicyState = e
        .storage()
        .persistent()
        .get(&k)
        .unwrap_or_else(|| panic_with_error!(e, TeenPolicyError::NotInstalled));
    e.storage()
        .persistent()
        .extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND);
    state
}

fn save(e: &Env, smart_account: &Address, rule_id: u32, state: &TeenPolicyState) {
    let k = key(smart_account, rule_id);
    e.storage().persistent().set(&k, state);
    e.storage()
        .persistent()
        .extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND);
}

#[contractimpl]
impl Policy for TeenPolicy {
    type AccountParams = TeenPolicyParams;

    fn enforce(
        e: &Env,
        context: Context,
        authenticated_signers: Vec<Signer>,
        context_rule: ContextRule,
        smart_account: Address,
    ) {
        smart_account.require_auth();

        if authenticated_signers.is_empty() {
            panic_with_error!(e, TeenPolicyError::NoSigners)
        }

        let (to, amount) = match &context {
            Context::Contract(ContractContext { fn_name, args, .. })
                if fn_name == &symbol_short!("transfer") =>
            {
                let to = args
                    .get(1)
                    .and_then(|v| Address::try_from_val(e, &v).ok())
                    .unwrap_or_else(|| panic_with_error!(e, TeenPolicyError::NotATransfer));
                let amount = args
                    .get(2)
                    .and_then(|v| i128::try_from_val(e, &v).ok())
                    .unwrap_or_else(|| panic_with_error!(e, TeenPolicyError::NotATransfer));
                (to, amount)
            }
            _ => panic_with_error!(e, TeenPolicyError::NotATransfer),
        };

        if amount < 0 {
            panic_with_error!(e, TeenPolicyError::NegativeAmount)
        }

        let mut state = load(e, &smart_account, context_rule.id);
        let p = &state.params;

        if p.blocked.contains(&to) {
            panic_with_error!(e, TeenPolicyError::MerchantBlocked)
        }
        if amount > p.per_payment_cap {
            panic_with_error!(e, TeenPolicyError::OverPaymentCap)
        }

        let now = e.ledger().sequence();
        if now >= state.window_start.saturating_add(p.period_ledgers) {
            state.window_start = now;
            state.spent_in_window = 0;
        }
        let new_total = state.spent_in_window + amount;
        if new_total > p.period_cap {
            panic_with_error!(e, TeenPolicyError::OverPeriodCap)
        }
        state.spent_in_window = new_total;
        save(e, &smart_account, context_rule.id, &state);

        PaymentAllowed {
            smart_account,
            context_rule_id: context_rule.id,
            to,
            amount,
            spent_in_window: new_total,
        }
        .publish(e);
    }

    fn install(
        e: &Env,
        install_params: TeenPolicyParams,
        context_rule: ContextRule,
        smart_account: Address,
    ) {
        smart_account.require_auth();

        if !matches!(context_rule.context_type, ContextRuleType::CallContract(_)) {
            panic_with_error!(e, TeenPolicyError::OnlyCallContract)
        }
        validate(e, &install_params);

        if e.storage()
            .persistent()
            .has(&key(&smart_account, context_rule.id))
        {
            panic_with_error!(e, TeenPolicyError::AlreadyInstalled)
        }

        let state = TeenPolicyState {
            params: install_params.clone(),
            window_start: e.ledger().sequence(),
            spent_in_window: 0,
        };
        save(e, &smart_account, context_rule.id, &state);

        PolicyInstalled {
            smart_account,
            context_rule_id: context_rule.id,
            params: install_params,
        }
        .publish(e);
    }

    fn uninstall(e: &Env, context_rule: ContextRule, smart_account: Address) {
        smart_account.require_auth();
        let k = key(&smart_account, context_rule.id);
        if !e.storage().persistent().has(&k) {
            panic_with_error!(e, TeenPolicyError::NotInstalled)
        }
        e.storage().persistent().remove(&k);
        PolicyUninstalled {
            smart_account,
            context_rule_id: context_rule.id,
        }
        .publish(e);
    }
}

#[contractimpl]
impl TeenPolicy {
    /// Replace the rules. Must be authorized by the smart account through a
    /// rule that needs the parent (the teen-alone rule only covers the token
    /// contract, so the teen cannot loosen their own limits).
    pub fn update(e: Env, smart_account: Address, context_rule_id: u32, params: TeenPolicyParams) {
        smart_account.require_auth();
        validate(&e, &params);
        let mut state = load(&e, &smart_account, context_rule_id);
        state.params = params.clone();
        save(&e, &smart_account, context_rule_id, &state);
        PolicyUpdated {
            smart_account,
            context_rule_id,
            params,
        }
        .publish(&e);
    }

    /// Current rules and spending window, for dashboards.
    pub fn get_state(e: Env, smart_account: Address, context_rule_id: u32) -> TeenPolicyState {
        load(&e, &smart_account, context_rule_id)
    }

    /// How much the teen can still spend alone in the current window.
    pub fn remaining(e: Env, smart_account: Address, context_rule_id: u32) -> i128 {
        let state = load(&e, &smart_account, context_rule_id);
        let now = e.ledger().sequence();
        if now
            >= state
                .window_start
                .saturating_add(state.params.period_ledgers)
        {
            state.params.period_cap
        } else {
            state.params.period_cap - state.spent_in_window
        }
    }
}

#[cfg(test)]
mod test;
