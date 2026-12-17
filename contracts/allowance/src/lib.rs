//! # Allowance
//!
//! Weekly pocket money without a server. A parent creates a plan for a teen,
//! funds it, and the teen claims what has accrued since their last claim.
//! Nobody has to run a cron job: the contract works out how many periods
//! have passed from the ledger timestamp.
//!
//! - Missed periods pile up, but only up to `max_backlog` periods, so a
//!   forgotten wallet does not drain the whole plan at once.
//! - The parent can top up, pause, change the amount, or withdraw what is
//!   left at any time.
//!
//! One deployed instance serves every family: plans are keyed by
//! `(parent, teen)`.
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Env,
};

const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_EXTEND: u32 = 60 * DAY_IN_LEDGERS;
const TTL_THRESHOLD: u32 = TTL_EXTEND - 7 * DAY_IN_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum AllowanceError {
    PlanNotFound = 1,
    PlanExists = 2,
    InvalidParams = 3,
    Paused = 4,
    NothingToClaim = 5,
    InsufficientBalance = 6,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Plan {
    /// Token paid out (for example EURC or USDC).
    pub token: Address,
    /// Amount per period, in token base units.
    pub amount: i128,
    /// Period length in seconds (604,800 for weekly).
    pub period_secs: u64,
    /// Most periods that can pile up unclaimed.
    pub max_backlog: u32,
    /// Funds held for this plan.
    pub balance: i128,
    /// Timestamp from which unclaimed periods are counted.
    pub last_claim: u64,
    pub paused: bool,
}

#[contracttype]
enum StorageKey {
    Plan(Address, Address),
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct PlanCreated {
    #[topic]
    pub parent: Address,
    #[topic]
    pub teen: Address,
    pub token: Address,
    pub amount: i128,
    pub period_secs: u64,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct Funded {
    #[topic]
    pub parent: Address,
    #[topic]
    pub teen: Address,
    pub amount: i128,
    pub balance: i128,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct Claimed {
    #[topic]
    pub parent: Address,
    #[topic]
    pub teen: Address,
    pub amount: i128,
    pub periods: u64,
    pub balance: i128,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct Withdrawn {
    #[topic]
    pub parent: Address,
    #[topic]
    pub teen: Address,
    pub amount: i128,
    pub balance: i128,
}

#[contract]
pub struct Allowance;

fn key(parent: &Address, teen: &Address) -> StorageKey {
    StorageKey::Plan(parent.clone(), teen.clone())
}

fn load(e: &Env, parent: &Address, teen: &Address) -> Plan {
    let k = key(parent, teen);
    let plan: Plan = e
        .storage()
        .persistent()
        .get(&k)
        .unwrap_or_else(|| panic_with_error!(e, AllowanceError::PlanNotFound));
    e.storage()
        .persistent()
        .extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND);
    plan
}

fn save(e: &Env, parent: &Address, teen: &Address, plan: &Plan) {
    let k = key(parent, teen);
    e.storage().persistent().set(&k, plan);
    e.storage()
        .persistent()
        .extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND);
}

/// Periods accrued and the amount they are worth, before balance limits.
fn accrued(e: &Env, plan: &Plan) -> (u64, i128) {
    let now = e.ledger().timestamp();
    let elapsed = now.saturating_sub(plan.last_claim);
    let periods = (elapsed / plan.period_secs).min(plan.max_backlog as u64);
    (periods, plan.amount * periods as i128)
}

#[contractimpl]
impl Allowance {
    /// Create a plan. The first period accrues one `period_secs` from now.
    pub fn create(
        e: Env,
        parent: Address,
        teen: Address,
        token: Address,
        amount: i128,
        period_secs: u64,
        max_backlog: u32,
    ) {
        parent.require_auth();
        if amount <= 0 || period_secs == 0 || max_backlog == 0 || parent == teen {
            panic_with_error!(&e, AllowanceError::InvalidParams)
        }
        if e.storage().persistent().has(&key(&parent, &teen)) {
            panic_with_error!(&e, AllowanceError::PlanExists)
        }
        let plan = Plan {
            token: token.clone(),
            amount,
            period_secs,
            max_backlog,
            balance: 0,
            last_claim: e.ledger().timestamp(),
            paused: false,
        };
        save(&e, &parent, &teen, &plan);
        PlanCreated {
            parent,
            teen,
            token,
            amount,
            period_secs,
        }
        .publish(&e);
    }

    /// Move `amount` from the parent into the plan.
    pub fn fund(e: Env, parent: Address, teen: Address, amount: i128) {
        parent.require_auth();
        if amount <= 0 {
            panic_with_error!(&e, AllowanceError::InvalidParams)
        }
        let mut plan = load(&e, &parent, &teen);
        token::Client::new(&e, &plan.token).transfer(
            &parent,
            e.current_contract_address(),
            &amount,
        );
        plan.balance += amount;
        save(&e, &parent, &teen, &plan);
        Funded {
            parent,
            teen,
            amount,
            balance: plan.balance,
        }
        .publish(&e);
    }

    /// Pay the teen everything accrued since the last claim. Returns the
    /// amount paid.
    pub fn claim(e: Env, parent: Address, teen: Address) -> i128 {
        teen.require_auth();
        let mut plan = load(&e, &parent, &teen);
        if plan.paused {
            panic_with_error!(&e, AllowanceError::Paused)
        }
        let (periods, owed) = accrued(&e, &plan);
        if periods == 0 {
            panic_with_error!(&e, AllowanceError::NothingToClaim)
        }
        if owed > plan.balance {
            panic_with_error!(&e, AllowanceError::InsufficientBalance)
        }
        plan.balance -= owed;
        // Advance by whole periods so a late claim does not lose time,
        // except when the backlog cap cut periods off.
        let now = e.ledger().timestamp();
        let advanced = plan.last_claim + periods * plan.period_secs;
        plan.last_claim = if now - advanced >= plan.period_secs {
            now
        } else {
            advanced
        };
        token::Client::new(&e, &plan.token).transfer(&e.current_contract_address(), &teen, &owed);
        save(&e, &parent, &teen, &plan);
        Claimed {
            parent,
            teen,
            amount: owed,
            periods,
            balance: plan.balance,
        }
        .publish(&e);
        owed
    }

    /// Change the amount per period. Applies from the next claim.
    pub fn set_amount(e: Env, parent: Address, teen: Address, amount: i128) {
        parent.require_auth();
        if amount <= 0 {
            panic_with_error!(&e, AllowanceError::InvalidParams)
        }
        let mut plan = load(&e, &parent, &teen);
        plan.amount = amount;
        save(&e, &parent, &teen, &plan);
    }

    /// Pause or resume claims. Resuming restarts the clock, so paused
    /// periods are not owed.
    pub fn set_paused(e: Env, parent: Address, teen: Address, paused: bool) {
        parent.require_auth();
        let mut plan = load(&e, &parent, &teen);
        if plan.paused && !paused {
            plan.last_claim = e.ledger().timestamp();
        }
        plan.paused = paused;
        save(&e, &parent, &teen, &plan);
    }

    /// Return `amount` of the plan's balance to the parent.
    pub fn withdraw(e: Env, parent: Address, teen: Address, amount: i128) {
        parent.require_auth();
        let mut plan = load(&e, &parent, &teen);
        if amount <= 0 {
            panic_with_error!(&e, AllowanceError::InvalidParams)
        }
        if amount > plan.balance {
            panic_with_error!(&e, AllowanceError::InsufficientBalance)
        }
        plan.balance -= amount;
        token::Client::new(&e, &plan.token).transfer(
            &e.current_contract_address(),
            &parent,
            &amount,
        );
        save(&e, &parent, &teen, &plan);
        Withdrawn {
            parent,
            teen,
            amount,
            balance: plan.balance,
        }
        .publish(&e);
    }

    pub fn get_plan(e: Env, parent: Address, teen: Address) -> Plan {
        load(&e, &parent, &teen)
    }

    /// What the teen could claim right now (0 if paused or underfunded).
    pub fn claimable(e: Env, parent: Address, teen: Address) -> i128 {
        let plan = load(&e, &parent, &teen);
        if plan.paused {
            return 0;
        }
        let (_, owed) = accrued(&e, &plan);
        if owed > plan.balance {
            0
        } else {
            owed
        }
    }
}

#[cfg(test)]
mod test;
