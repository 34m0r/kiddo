import { describe, expect, it } from "vitest";
import { decodePaymentRequest, encodePaymentRequest } from "./payments.js";

describe("payment requests", () => {
  it("round-trips", () => {
    const req = { destination: "CABC", amount: "4.5", assetCode: "EURK", memo: "order-7" };
    expect(decodePaymentRequest(encodePaymentRequest(req))).toEqual(req);
  });
  it("rejects other URIs", () => {
    expect(() => decodePaymentRequest("https://example.com")).toThrow();
  });
});
