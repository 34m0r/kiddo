/**
 * Bank top-ups through a SEP-24 anchor.
 *
 * Plan (Dec 26): read the anchor's stellar.toml, authenticate (SEP-45 for
 * contract accounts if the anchor supports it, otherwise SEP-10 with a
 * classic account and forward to the teen's wallet), then open the
 * interactive deposit URL and poll the transaction until it completes.
 */
export interface AnchorInfo {
  transferServer: string;
  webAuthEndpoint?: string;
  webAuthForContractsEndpoint?: string;
}

/** Minimal stellar.toml reader: just the keys Kiddo needs. */
export function parseStellarToml(toml: string): AnchorInfo {
  const get = (key: string) => toml.match(new RegExp(`^${key}\\s*=\\s*"([^"]+)"`, "m"))?.[1];
  const transferServer = get("TRANSFER_SERVER_SEP0024");
  if (!transferServer) throw new Error("Anchor does not publish TRANSFER_SERVER_SEP0024");
  return {
    transferServer,
    webAuthEndpoint: get("WEB_AUTH_ENDPOINT"),
    webAuthForContractsEndpoint: get("WEB_AUTH_FOR_CONTRACTS_ENDPOINT"),
  };
}

export async function getAnchorInfo(domain: string): Promise<AnchorInfo> {
  const res = await fetch(`https://${domain}/.well-known/stellar.toml`);
  if (!res.ok) throw new Error(`Could not read stellar.toml from ${domain}`);
  return parseStellarToml(await res.text());
}

/** True when the anchor can authenticate a smart account directly. */
export function supportsContractAccounts(info: AnchorInfo): boolean {
  return Boolean(info.webAuthForContractsEndpoint);
}
