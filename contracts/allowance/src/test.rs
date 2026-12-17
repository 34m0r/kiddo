#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env,
};

const WEEK: u64 = 604_800;
const FIVE_EUR: i128 = 5_0000000;

struct Setup<'a> {
    e: Env,
    client: AllowanceClient<'a>,
    token: TokenClient<'a>,
    parent: Address,
    teen: Address,
}

fn setup<'a>() -> Setup<'a> {
    let e = Env::default();
    e.mock_all_auths();
    e.ledger().with_mut(|l| l.timestamp = 1_700_000_000);

    let issuer = Address::generate(&e);
    let sac = e.register_stellar_asset_contract_v2(issuer);
    let token = TokenClient::new(&e, &sac.address());
    let parent = Address::generate(&e);
    let teen = Address::generate(&e);
    StellarAssetClient::new(&e, &sac.address()).mint(&parent, &(100 * FIVE_EUR));

    let id = e.register(Allowance, ());
    let client = AllowanceClient::new(&e, &id);
    client.create(&parent, &teen, &sac.address(), &FIVE_EUR, &WEEK, &4);
    Setup {
        e,
        client,
        token,
        parent,
        teen,
    }
}

fn advance(e: &Env, secs: u64) {
    e.ledger().with_mut(|l| l.timestamp += secs);
}

#[test]
fn teen_claims_one_week() {
    let s = setup();
    s.client.fund(&s.parent, &s.teen, &(4 * FIVE_EUR));
    advance(&s.e, WEEK);
    assert_eq!(s.client.claim(&s.parent, &s.teen), FIVE_EUR);
    assert_eq!(s.token.balance(&s.teen), FIVE_EUR);
    assert_eq!(s.client.get_plan(&s.parent, &s.teen).balance, 3 * FIVE_EUR);
}

#[test]
fn nothing_to_claim_before_a_week() {
    let s = setup();
    s.client.fund(&s.parent, &s.teen, &FIVE_EUR);
    advance(&s.e, WEEK - 1);
    let res = s.client.try_claim(&s.parent, &s.teen);
    assert_eq!(
        res.err().unwrap().unwrap(),
        AllowanceError::NothingToClaim.into()
    );
}

#[test]
fn backlog_is_capped() {
    let s = setup();
    s.client.fund(&s.parent, &s.teen, &(10 * FIVE_EUR));
    advance(&s.e, 9 * WEEK);
    assert_eq!(s.client.claim(&s.parent, &s.teen), 4 * FIVE_EUR);
    // The clock restarted at the claim, so nothing more is owed yet.
    assert_eq!(s.client.claimable(&s.parent, &s.teen), 0);
}

#[test]
fn late_claim_keeps_partial_week() {
    let s = setup();
    s.client.fund(&s.parent, &s.teen, &(4 * FIVE_EUR));
    advance(&s.e, WEEK + WEEK / 2);
    s.client.claim(&s.parent, &s.teen);
    advance(&s.e, WEEK / 2);
    assert_eq!(s.client.claimable(&s.parent, &s.teen), FIVE_EUR);
}

#[test]
fn underfunded_claim_fails() {
    let s = setup();
    advance(&s.e, WEEK);
    let res = s.client.try_claim(&s.parent, &s.teen);
    assert_eq!(
        res.err().unwrap().unwrap(),
        AllowanceError::InsufficientBalance.into()
    );
}

#[test]
fn paused_plan_cannot_be_claimed_and_resume_restarts_clock() {
    let s = setup();
    s.client.fund(&s.parent, &s.teen, &(4 * FIVE_EUR));
    s.client.set_paused(&s.parent, &s.teen, &true);
    advance(&s.e, 2 * WEEK);
    let res = s.client.try_claim(&s.parent, &s.teen);
    assert_eq!(res.err().unwrap().unwrap(), AllowanceError::Paused.into());
    s.client.set_paused(&s.parent, &s.teen, &false);
    assert_eq!(s.client.claimable(&s.parent, &s.teen), 0);
}

#[test]
fn parent_withdraws_remaining_balance() {
    let s = setup();
    s.client.fund(&s.parent, &s.teen, &(2 * FIVE_EUR));
    s.client.withdraw(&s.parent, &s.teen, &(2 * FIVE_EUR));
    assert_eq!(s.token.balance(&s.parent), 100 * FIVE_EUR);
    let res = s.client.try_withdraw(&s.parent, &s.teen, &1);
    assert_eq!(
        res.err().unwrap().unwrap(),
        AllowanceError::InsufficientBalance.into()
    );
}

#[test]
fn duplicate_plan_is_refused() {
    let s = setup();
    let res = s
        .client
        .try_create(&s.parent, &s.teen, &s.token.address, &FIVE_EUR, &WEEK, &4);
    assert_eq!(
        res.err().unwrap().unwrap(),
        AllowanceError::PlanExists.into()
    );
}
