import { describe, expect, it } from "vitest";
import { fromBaseUnits, toBaseUnits } from "./units.js";

describe("units", () => {
  it("round-trips amounts", () => {
    for (const a of ["0", "1", "12.5", "0.0000001", "1000000.1234567"]) {
      expect(fromBaseUnits(toBaseUnits(a))).toBe(a);
    }
  });
  it("rejects bad input", () => {
    for (const a of ["-1", "1.12345678", "abc", ""]) {
      expect(() => toBaseUnits(a)).toThrow();
    }
  });
});
