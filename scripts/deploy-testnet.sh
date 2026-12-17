#!/usr/bin/env bash
# Deploy Kiddo's contracts and a demo token to Stellar testnet, then write
# the public IDs to .env.local and deployments/testnet.json.
# Needs: stellar CLI 30.x, Rust with the wasm32v1-none target.
set -euo pipefail
cd "$(dirname "$0")/.."

NETWORK=testnet
DEPLOYER=kiddo-deployer
SHOP=kiddo-shop
TOKEN_CODE=${TOKEN_CODE:-EURK}

key_exists() { stellar keys address "$1" >/dev/null 2>&1; }

for k in "$DEPLOYER" "$SHOP"; do
  if ! key_exists "$k"; then
    echo "Creating and funding testnet key $k"
    stellar keys generate "$k" --network "$NETWORK" --fund
  fi
done
DEPLOYER_ADDR=$(stellar keys address "$DEPLOYER")
SHOP_ADDR=$(stellar keys address "$SHOP")

echo "Building contracts"
stellar contract build

deploy() {
  stellar contract deploy --wasm "target/wasm32v1-none/release/$1.wasm" \
    --source "$DEPLOYER" --network "$NETWORK" --alias "kiddo-$1"
}
ALLOWANCE=$(deploy allowance)
TEEN_POLICY=$(deploy teen_policy)

echo "Deploying demo token $TOKEN_CODE (issuer: deployer)"
TOKEN=$(stellar contract asset deploy --asset "$TOKEN_CODE:$DEPLOYER_ADDR" \
  --source "$DEPLOYER" --network "$NETWORK" 2>/dev/null || \
  stellar contract id asset --asset "$TOKEN_CODE:$DEPLOYER_ADDR" --network "$NETWORK")

# Start from the example so the shared Smart Account Kit values come along.
grep -v -E '^VITE_(ALLOWANCE_CONTRACT|TEEN_POLICY_CONTRACT|TOKEN_CONTRACT|TOKEN_CODE|SHOP_ADDRESS)=' .env.example > .env.local
cat >> .env.local <<ENV
VITE_ALLOWANCE_CONTRACT=$ALLOWANCE
VITE_TEEN_POLICY_CONTRACT=$TEEN_POLICY
VITE_TOKEN_CONTRACT=$TOKEN
VITE_TOKEN_CODE=$TOKEN_CODE
VITE_SHOP_ADDRESS=$SHOP_ADDR
ENV

mkdir -p deployments
cat > deployments/testnet.json <<JSON
{
  "network": "testnet",
  "deployedAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "allowance": "$ALLOWANCE",
  "teenPolicy": "$TEEN_POLICY",
  "token": { "code": "$TOKEN_CODE", "issuer": "$DEPLOYER_ADDR", "contract": "$TOKEN" },
  "shop": "$SHOP_ADDR"
}
JSON

echo
echo "Done. Allowance: $ALLOWANCE"
echo "      Teen policy: $TEEN_POLICY"
echo "      Token: $TOKEN"
echo "Wrote .env.local and deployments/testnet.json"
