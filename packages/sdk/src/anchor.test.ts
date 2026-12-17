import { describe, expect, it } from "vitest";
import { parseStellarToml, supportsContractAccounts } from "./anchor.js";

describe("stellar.toml", () => {
  it("reads SEP-24 and auth endpoints", () => {
    const info = parseStellarToml(
      'TRANSFER_SERVER_SEP0024="https://a.test/sep24"\nWEB_AUTH_ENDPOINT="https://a.test/auth"\n',
    );
    expect(info.transferServer).toBe("https://a.test/sep24");
    expect(supportsContractAccounts(info)).toBe(false);
  });
  it("fails without SEP-24", () => {
    expect(() => parseStellarToml('WEB_AUTH_ENDPOINT="x"')).toThrow();
  });
});
