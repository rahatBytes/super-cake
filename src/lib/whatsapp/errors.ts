/**
 * Meta's WhatsApp Cloud API rejection payloads, turned into something a shop
 * owner can act on.
 *
 * While the business behind a WhatsApp account is restricted (the normal state
 * until Business Verification is approved) every Graph call — even a plain GET
 * of the phone number — comes back as HTTP 400 with
 * `{"error":{"message":"API access blocked.","code":200,
 * "error_subcode":5258005}}`. Nothing in the app can fix that, so the admin
 * screens say what it is and where to go instead of showing the raw JSON.
 */
export const WHATSAPP_SUPPORT_URL = "https://business.facebook.com/business-support-home";

export const WHATSAPP_BLOCKED_TEXT_BN =
  "Meta API অ্যাক্সেস ব্লকড — Business Verification অনুমোদন না হওয়া পর্যন্ত WhatsApp মেসেজ পাঠানো যাবে না।";

const BLOCKED_CODE = 200;
const BLOCKED_SUBCODE = 5258005;

/**
 * The `error` object from a Graph API failure payload.
 *
 * Send failures are stored with a human prefix in front of Meta's JSON
 * (`outside 24h window and templates disabled: {...}`), so the payload is
 * sliced out of the surrounding text instead of requiring a pure JSON body.
 */
function graphError(detail: string): Record<string, unknown> | null {
  const start = detail.indexOf("{");
  const end = detail.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(detail.slice(start, end + 1)) as unknown;
    const node = Array.isArray(parsed) ? parsed[0] : parsed;
    const err = (node as { error?: unknown } | null)?.error ?? node;
    return err && typeof err === "object" ? (err as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** True when Meta blocked the *app's* API access, not just this one message. */
export function isApiAccessBlocked(detail?: string | null): boolean {
  const raw = (detail ?? "").trim();
  if (!raw) return false;
  const err = graphError(raw);
  if (
    err &&
    Number(err.code) === BLOCKED_CODE &&
    Number(err.error_subcode) === BLOCKED_SUBCODE
  ) {
    return true;
  }
  return /API access blocked/i.test(raw);
}

/** Short, human-readable version of a stored send failure for the admin log. */
export function humanizeWhatsAppDetail(
  detail: string | null | undefined,
  max = 220,
): string {
  const raw = (detail ?? "").trim();
  if (!raw) return "";
  if (isApiAccessBlocked(raw)) return WHATSAPP_BLOCKED_TEXT_BN;

  let text = raw;
  const err = graphError(raw);
  if (err) {
    const parts = [err.title, err.message, err.error_user_msg].filter(
      (v): v is string => typeof v === "string" && v.length > 0,
    );
    if (parts.length) text = parts.join(" — ");
  }
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
