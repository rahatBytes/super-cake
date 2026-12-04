import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Meta signs every webhook POST with `X-Hub-Signature-256: sha256=<hex>`,
 * an HMAC-SHA256 of the *raw* request body keyed by the App Secret.
 *
 * Pure on purpose (no env access, no framework imports) so the webhook route
 * and `node --test` share exactly the same check.
 */
export function verifyMetaSignature(
  raw: string,
  signature: string | null | undefined,
  appSecret: string,
): boolean {
  if (!appSecret || !signature) return false;
  // Some proxies pass the header value through with padding around it, so
  // trim the whole value before looking for the algorithm prefix.
  const header = signature.trim();
  if (!header.startsWith("sha256=")) return false;

  const received = header.slice("sha256=".length).trim();
  // A SHA-256 hex digest is exactly 64 hex characters. Rejecting anything
  // else up front keeps a malformed header out of Buffer/timingSafeEqual.
  if (!/^[0-9a-f]{64}$/i.test(received)) return false;

  const expected = createHmac("sha256", appSecret).update(raw, "utf8").digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(received.toLowerCase(), "hex");

  return a.length === b.length && timingSafeEqual(a, b);
}
