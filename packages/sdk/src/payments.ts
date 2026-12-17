/**
 * Payment requests between the shop and the teen app. A shop shows a QR
 * code holding a SEP-7 style URI; the teen app scans and parses it.
 */
export interface PaymentRequest {
  destination: string;
  amount: string;
  assetCode: string;
  memo?: string;
}

export function encodePaymentRequest(req: PaymentRequest): string {
  const params = new URLSearchParams({
    destination: req.destination,
    amount: req.amount,
    asset_code: req.assetCode,
  });
  if (req.memo) params.set("memo", req.memo);
  return `web+stellar:pay?${params.toString()}`;
}

export function decodePaymentRequest(uri: string): PaymentRequest {
  const prefix = "web+stellar:pay?";
  if (!uri.startsWith(prefix)) throw new Error("Not a Stellar payment request");
  const params = new URLSearchParams(uri.slice(prefix.length));
  const destination = params.get("destination");
  const amount = params.get("amount");
  const assetCode = params.get("asset_code");
  if (!destination || !amount || !assetCode) throw new Error("Payment request is missing fields");
  return { destination, amount, assetCode, memo: params.get("memo") ?? undefined };
}
