/** Stellar tokens use 7 decimal places. */
export const DECIMALS = 7;
const SCALE = 10n ** BigInt(DECIMALS);

/** "12.5" -> 125000000n. Rejects more than 7 decimals and negatives. */
export function toBaseUnits(amount: string): bigint {
  const trimmed = amount.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(trimmed)) throw new Error(`Invalid amount: ${amount}`);
  const [whole = "0", frac = ""] = trimmed.split(".");
  return BigInt(whole) * SCALE + BigInt(frac.padEnd(DECIMALS, "0"));
}

/** 125000000n -> "12.5" */
export function fromBaseUnits(value: bigint): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const whole = abs / SCALE;
  const frac = (abs % SCALE).toString().padStart(DECIMALS, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${frac ? `.${frac}` : ""}`;
}

/** Ledgers close about every 5 seconds; use this only for display. */
export const LEDGERS_PER_DAY = 17_280;
export const SECONDS_PER_WEEK = 604_800;
