import { createHmac, randomInt } from "crypto";

/** OTP codes expire 10 minutes after they are issued. */
export const OTP_TTL_MS = 10 * 60_000;
export const MAX_OTP_ATTEMPTS = 5;

/**
 * Shared secret for hashing OTP codes at rest. Falls back through the two
 * auth secrets and finally to a development-only value so local runs work
 * without configuration.
 */
export function otpSecret(): string {
  return (
    process.env.OTP_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "super-cake-development-only-otp-secret"
  );
}

/** One-way hash of the code the customer received — stored, never the code. */
export function hashOtp(code: string): string {
  return createHmac("sha256", otpSecret()).update(code.trim()).digest("hex");
}

/** A random six digit code, zero-padded so short values keep their shape. */
export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** The OTP window in whole minutes, for the UI's "code expires in" copy. */
export function otpExpiryMinutes(): number {
  return Math.round(OTP_TTL_MS / 60_000);
}
