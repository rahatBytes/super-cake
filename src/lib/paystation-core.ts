/**
 * PayStation's pure helpers — status normalisation and endpoint choice.
 *
 * Kept free of `@/lib` aliases and network/store imports so the gateway's
 * messy status spellings can be unit-tested in isolation (see
 * tests/paystation.test.ts). `paystation.ts` re-exports all of it, so
 * callers keep importing from the one place they already know.
 */

export type TrxStatus = "processing" | "success" | "failed" | "refund";

const SANDBOX_BASE = "https://sandbox.paystation.com.bd";
const LIVE_BASE = "https://api.paystation.com.bd";

export function payStationConfigured(): boolean {
  return Boolean(
    process.env.PAYSTATION_MERCHANT_ID?.trim() && process.env.PAYSTATION_PASSWORD?.trim(),
  );
}

/** Sandbox by default; set PAYSTATION_BASE_URL (or PAYSTATION_LIVE=true) for production. */
export function payStationBaseUrl(): string {
  const raw = (process.env.PAYSTATION_BASE_URL ?? "").trim().replace(/\/+$/, "");
  if (raw) return raw;
  return process.env.PAYSTATION_LIVE === "true" ? LIVE_BASE : SANDBOX_BASE;
}

/**
 * The docs promise `processing | success | failed | refund`, but the API
 * actually answers `successful` for a completed payment and the IPN has been
 * documented as `Success`. Map every known spelling onto the canonical four —
 * otherwise a paid order silently fails to settle.
 */
const TRX_STATUS_ALIASES: Record<string, TrxStatus> = {
  processing: "processing",
  pending: "processing",
  initiated: "processing",
  success: "success",
  successful: "success",
  complete: "success",
  completed: "success",
  paid: "success",
  failed: "failed",
  failure: "failed",
  refund: "refund",
  refunded: "refund",
};

/** Canonical status for any gateway spelling; undefined = value we don't know. */
export function normalizeTrxStatus(value: unknown): TrxStatus | undefined {
  return TRX_STATUS_ALIASES[String(value ?? "").trim().toLowerCase()];
}

/** True only for an explicitly successful transaction (never for unknowns). */
export function isSuccessfulTrxStatus(value: unknown): boolean {
  return normalizeTrxStatus(value) === "success";
}
