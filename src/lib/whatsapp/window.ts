import { toE164 } from "@/lib/utils";
import { waDb } from "./db";
import { isWithinServiceWindow } from "./window-core";

/**
 * Row type used to remember when a customer last messaged us.
 *
 * Reuses `whatsapp_messages` (status `skipped`, ISO timestamp in `detail`) so
 * no migration is needed; the admin log filters these rows out. The in-process
 * map keeps the common case free of a database round trip and is the whole
 * store in local/demo mode.
 */
export const SERVICE_WINDOW_TYPE = "service_window";

const memory = new Map<string, number>();

/** Record an inbound customer message — opens/refreshes the 24h window. */
export async function markInboundMessage(
  phone: string,
  at: Date = new Date(),
): Promise<void> {
  const key = toE164(phone);
  if (!key) return;
  memory.set(key, at.getTime());

  const db = waDb();
  if (!db) return;

  try {
    // One row per phone: replace instead of piling up a row per message.
    await db
      .from("whatsapp_messages")
      .delete()
      .eq("type", SERVICE_WINDOW_TYPE)
      .eq("to_phone", key);
    const { error } = await db.from("whatsapp_messages").insert({
      type: SERVICE_WINDOW_TYPE,
      to_phone: key,
      status: "skipped",
      detail: at.toISOString(),
    });
    if (error) console.warn("[whatsapp window] save failed:", error.message);
  } catch (e) {
    console.warn("[whatsapp window] save failed:", (e as Error).message);
  }
}

/**
 * True when a free-form reply to this number is allowed right now.
 * Never throws — on any failure it answers "closed", which routes the caller
 * to a template instead of a rejected free-form send.
 */
export async function isServiceWindowOpen(
  phone: string,
  now: number = Date.now(),
): Promise<boolean> {
  const key = toE164(phone);
  if (!key) return false;

  const cached = memory.get(key);
  if (cached != null && isWithinServiceWindow(cached, now)) return true;

  const db = waDb();
  if (!db) return isWithinServiceWindow(cached, now);

  try {
    const { data, error } = await db
      .from("whatsapp_messages")
      .select("detail")
      .eq("type", SERVICE_WINDOW_TYPE)
      .eq("to_phone", key)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return isWithinServiceWindow(cached, now);

    const stored = Date.parse(String(data.detail));
    if (Number.isFinite(stored)) memory.set(key, stored);
    return isWithinServiceWindow(stored, now);
  } catch {
    return isWithinServiceWindow(cached, now);
  }
}
