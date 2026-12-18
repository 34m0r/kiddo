//! # Demo faucet (testnet only)
//!
//! Stands in for a bank top-up while the SEP-24 flow is built. The faucet is
//! the admin of the demo token's Stellar Asset Contract, so it can mint. Each
//! address may drip once per `cooldown_secs`, up to `drip_amount`.
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Env,
};

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum FaucetError {
    TooSoon = 1,
}

#[contracttype]
enum Key {
    Token,
    Amount,
    Cooldown,
    Last(Address),
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct Dripped {
    #[topic]
    pub to: Address,
    pub amount: i128,
}

#[contract]
pub struct Faucet;

#[contractimpl]
impl Faucet {
    pub fn __constructor(e: Env, token: Address, drip_amount: i128, cooldown_secs: u64) {
        e.storage().instance().set(&Key::Token, &token);
        e.storage().instance().set(&Key::Amount, &drip_amount);
        e.storage().instance().set(&Key::Cooldown, &cooldown_secs);
    }

    /// Mint `drip_amount` to `to`. `to` must authorize, so a wallet can only
    /// fill itself.
    pub fn drip(e: Env, to: Address) -> i128 {
        to.require_auth();
        let now = e.ledger().timestamp();
        let cooldown: u64 = e.storage().instance().get(&Key::Cooldown).unwrap();
        let last_key = Key::Last(to.clone());
        if let Some(last) = e.storage().temporary().get::<_, u64>(&last_key) {
            if now < last + cooldown {
                panic_with_error!(&e, FaucetError::TooSoon)
            }
        }
        let token: Address = e.storage().instance().get(&Key::Token).unwrap();
        let amount: i128 = e.storage().instance().get(&Key::Amount).unwrap();
        token::StellarAssetClient::new(&e, &token).mint(&to, &amount);
        e.storage().temporary().set(&last_key, &now);
        e.storage().instance().extend_ttl(17_280, 30 * 17_280);
        Dripped { to, amount }.publish(&e);
        amount
    }
}

#[cfg(test)]
mod test {
    extern crate std;
    use super::*;
    use soroban_sdk::testutils::{Address as _, Ledger};

    #[test]
    fn drips_once_per_cooldown() {
        let e = Env::default();
        e.mock_all_auths();
        let sac = e.register_stellar_asset_contract_v2(Address::generate(&e));
        let faucet = e.register(Faucet, (sac.address(), 100_0000000i128, 3600u64));
        token::StellarAssetClient::new(&e, &sac.address()).set_admin(&faucet);
        let client = FaucetClient::new(&e, &faucet);
        let user = Address::generate(&e);

        assert_eq!(client.drip(&user), 100_0000000);
        assert_eq!(
            client.try_drip(&user).err().unwrap().unwrap(),
            FaucetError::TooSoon.into()
        );
        e.ledger().with_mut(|l| l.timestamp += 3600);
        client.drip(&user);
        assert_eq!(
            token::TokenClient::new(&e, &sac.address()).balance(&user),
            200_0000000
        );
    }
}
