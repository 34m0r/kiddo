#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    auth::{Context, ContractContext},
    symbol_short,
    testutils::{Address as _, Ledger},
    vec, Address, Env, IntoVal, String, Vec,
};
use stellar_accounts::smart_account::{ContextRule, ContextRuleType, Signer};

struct Setup<'a> {
    e: Env,
    client: TeenPolicyClient<'a>,
    account: Address,
    token: Address,
    rule: ContextRule,
}

fn rule(e: &Env, token: &Address, teen: &Address) -> ContextRule {
    ContextRule {
        id: 1,
        context_type: ContextRuleType::CallContract(token.clone()),
        name: String::from_str(e, "teen alone"),
        signers: vec![e, Signer::Delegated(teen.clone())],
        signer_ids: Vec::new(e),
        policies: Vec::new(e),
        policy_ids: Vec::new(e),
        valid_until: None,
    }
}

fn params(e: &Env, blocked: Vec<Address>) -> TeenPolicyParams {
    let _ = e;
    TeenPolicyParams {
        per_payment_cap: 20_0000000,
        period_cap: 30_0000000,
        period_ledgers: DAY_IN_LEDGERS,
        blocked,
    }
}

fn setup<'a>(blocked: &[Address]) -> Setup<'a> {
    let e = Env::default();
    e.mock_all_auths();
    let id = e.register(TeenPolicy, ());
    let client = TeenPolicyClient::new(&e, &id);
    let account = Address::generate(&e);
    let token = Address::generate(&e);
    let teen = Address::generate(&e);
    let r = rule(&e, &token, &teen);
    let mut b = Vec::new(&e);
    for a in blocked {
        b.push_back(a.clone());
    }
    client.install(&params(&e, b), &r, &account);
    Setup {
        e,
        client,
        account,
        token,
        rule: r,
    }
}

fn transfer(e: &Env, token: &Address, from: &Address, to: &Address, amount: i128) -> Context {
    Context::Contract(ContractContext {
        contract: token.clone(),
        fn_name: symbol_short!("transfer"),
        args: vec![e, from.into_val(e), to.into_val(e), amount.into_val(e)],
    })
}

fn signers(s: &Setup) -> Vec<Signer> {
    s.rule.signers.clone()
}

#[test]
fn allows_payment_within_limits() {
    let s = setup(&[]);
    let shop = Address::generate(&s.e);
    let ctx = transfer(&s.e, &s.token, &s.account, &shop, 5_0000000);
    s.client.enforce(&ctx, &signers(&s), &s.rule, &s.account);
    assert_eq!(s.client.remaining(&s.account, &1), 25_0000000);
}

#[test]
fn refuses_over_payment_cap() {
    let s = setup(&[]);
    let shop = Address::generate(&s.e);
    let ctx = transfer(&s.e, &s.token, &s.account, &shop, 21_0000000);
    let res = s
        .client
        .try_enforce(&ctx, &signers(&s), &s.rule, &s.account);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::OverPaymentCap.into()
    );
}

#[test]
fn refuses_over_period_cap_then_resets() {
    let s = setup(&[]);
    let shop = Address::generate(&s.e);
    let pay = |amt: i128| transfer(&s.e, &s.token, &s.account, &shop, amt);

    s.client
        .enforce(&pay(20_0000000), &signers(&s), &s.rule, &s.account);
    let res = s
        .client
        .try_enforce(&pay(15_0000000), &signers(&s), &s.rule, &s.account);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::OverPeriodCap.into()
    );

    s.e.ledger()
        .with_mut(|l| l.sequence_number += DAY_IN_LEDGERS);
    s.client
        .enforce(&pay(15_0000000), &signers(&s), &s.rule, &s.account);
    assert_eq!(s.client.remaining(&s.account, &1), 15_0000000);
}

#[test]
fn refuses_blocked_merchant() {
    let s = setup(&[]);
    let casino = Address::generate(&s.e);
    let mut p = s.client.get_state(&s.account, &1).params;
    p.blocked.push_back(casino.clone());
    s.client.update(&s.account, &1, &p);

    let ctx = transfer(&s.e, &s.token, &s.account, &casino, 1_0000000);
    let res = s
        .client
        .try_enforce(&ctx, &signers(&s), &s.rule, &s.account);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::MerchantBlocked.into()
    );
}

#[test]
fn refuses_non_transfer_calls() {
    let s = setup(&[]);
    let ctx = Context::Contract(ContractContext {
        contract: s.token.clone(),
        fn_name: symbol_short!("approve"),
        args: vec![&s.e],
    });
    let res = s
        .client
        .try_enforce(&ctx, &signers(&s), &s.rule, &s.account);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::NotATransfer.into()
    );
}

#[test]
fn refuses_install_on_default_rule() {
    let e = Env::default();
    e.mock_all_auths();
    let id = e.register(TeenPolicy, ());
    let client = TeenPolicyClient::new(&e, &id);
    let account = Address::generate(&e);
    let mut r = rule(&e, &Address::generate(&e), &Address::generate(&e));
    r.context_type = ContextRuleType::Default;
    let res = client.try_install(&params(&e, Vec::new(&e)), &r, &account);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::OnlyCallContract.into()
    );
}

#[test]
fn refuses_invalid_params() {
    let s = setup(&[]);
    let mut p = s.client.get_state(&s.account, &1).params;
    p.per_payment_cap = p.period_cap + 1;
    let res = s.client.try_update(&s.account, &1, &p);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::InvalidParams.into()
    );
}

#[test]
fn uninstall_clears_state() {
    let s = setup(&[]);
    s.client.uninstall(&s.rule, &s.account);
    let res = s.client.try_get_state(&s.account, &1);
    assert_eq!(
        res.err().unwrap().unwrap(),
        TeenPolicyError::NotInstalled.into()
    );
}
