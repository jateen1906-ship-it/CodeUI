import type { EscrowPayment, PaymentState } from "./types";

/**
 * Maps backend EscrowStatus enum (CREATED, FUNDED, HELD, RELEASE_PENDING, RELEASED,
 * REFUND_REQUESTED, REFUNDED, CANCELLED) or the task escrow status ("none", "held", ...)
 * to the frontend PaymentState. Unknown values map to "none" so the UI never claims money
 * is held when it is not.
 */
export function adaptEscrowStatus(rawStatus?: string): PaymentState {
  const status = (rawStatus || "").toUpperCase();
  switch (status) {
    case "CREATED":
    case "AUTHORIZED":
      return "authorized";
    case "FUNDED":
    case "HELD":
      return "held";
    case "RELEASE_PENDING":
    case "TESTED":
      return "tested";
    case "APPROVED":
      return "approved";
    case "RELEASED":
      return "released";
    case "REFUND_REQUESTED":
    case "REFUNDED":
      return "refunded";
    case "CANCELLED":
      return "cancelled";
    default:
      return "none";
  }
}

function toAmount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

/**
 * Adapts backend escrow payment response from GET /api/v1/payment/escrow/{task_id}
 */
export function adaptEscrowPayment(raw: any): EscrowPayment {
  if (!raw || typeof raw !== "object") {
    return { state: "none", amount: 0, currency: "INR" };
  }

  const state = adaptEscrowStatus(raw.status || raw.state);
  const amount = toAmount(raw.reward ?? raw.amount);

  return { state, amount, currency: "INR" };
}
