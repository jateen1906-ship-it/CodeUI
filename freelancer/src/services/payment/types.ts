export type PaymentState =
  | "none"
  | "authorized"
  | "held"
  | "tested"
  | "approved"
  | "released"
  | "refunded"
  | "cancelled";

export interface EscrowPayment {
  state: PaymentState;
  amount: number;
  currency: "INR";
}
