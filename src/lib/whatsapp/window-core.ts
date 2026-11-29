/**
 * Meta's customer-service window.
 *
 * For 24 hours after the customer's last message a business may reply with
 * free-form text: no template approval, no per-message charge. Once the
 * window closes, free-form text is rejected (`#131047`) and only an approved
 * template can start the conversation again.
 */
export const SERVICE_WINDOW_MS = 24 * 60 * 60_000;

/**
 * Is `lastInboundAt` still inside the 24h window at `now`?
 *
 * Accepts an ISO string or epoch millis. Anything unparseable is treated as
 * "window closed" — the safe side, because that path uses a template.
 */
export function isWithinServiceWindow(
  lastInboundAt: string | number | null | undefined,
  now: number = Date.now(),
): boolean {
  if (lastInboundAt == null || lastInboundAt === "") return false;
  const ts =
    typeof lastInboundAt === "number" ? lastInboundAt : Date.parse(lastInboundAt);
  if (!Number.isFinite(ts)) return false;

  const age = now - ts;
  // A clock skew that puts the message in the future still means "just messaged".
  return age < SERVICE_WINDOW_MS;
}

/** Human-readable hint for logs when a free-form send was impossible. */
export function windowClosedHint(): string {
  return "24h service window closed — an approved template is required (set WHATSAPP_TEMPLATES_ENABLED=true)";
}
