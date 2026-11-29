import type { Cake } from "@/lib/types";

/**
 * The customer's details gate for a WhatsApp order.
 *
 * A confirm tap is only turned into an order once name, phone, address and
 * delivery date are all present; otherwise the customer is asked for the next
 * missing field. Extracted from `order.ts` (type-only import, no store) so it
 * is unit-testable with `node --test`.
 */
export interface OrderDraftGates {
  name?: string;
  phone?: string;
  address?: string;
  deliveryDate?: string;
}

export type DraftStep = "name" | "phone" | "address" | "date" | "confirm";

/** The next thing the draft still needs, or `confirm` when it is complete. */
export function nextDraftStep(draft: OrderDraftGates): DraftStep {
  if (!draft.name?.trim()) return "name";
  if (!draft.phone?.trim()) return "phone";
  if (!draft.address?.trim()) return "address";
  if (!draft.deliveryDate?.trim()) return "date";
  return "confirm";
}

/**
 * Type-narrowing form of the gate: after a `true` result the compiler knows
 * name, phone, address and delivery date are all real strings, so the order
 * can be built without non-null assertions.
 */
export function isDraftComplete(
  draft: OrderDraftGates,
): draft is Required<OrderDraftGates> {
  return nextDraftStep(draft) === "confirm";
}

/**
 * Price (and the weight actually charged) for the requested size.
 *
 * The chosen size row can disappear between the prompt and the confirm tap;
 * then the cake's base price is used, or the smallest available size when the
 * customer never picked one.
 */
export function priceFor(
  cake: Cake,
  weight?: number,
): { unitPrice: number; weight?: number } {
  const sizes = (cake.sizes ?? []).filter((s) => s.is_available);
  if (weight != null && sizes.length) {
    const size = sizes.find((s) => s.weight === weight);
    if (size) return { unitPrice: size.price, weight: size.weight };
    return { unitPrice: cake.base_price };
  }
  return { unitPrice: cake.base_price, weight: sizes[0]?.weight };
}

/**
 * Idempotency key for a WhatsApp order. Meta retries webhooks, so the same
 * `wamid` must resolve to the same order instead of creating a duplicate.
 */
export function orderIdempotencyKey(metaMessageId?: string): string | undefined {
  const id = metaMessageId?.trim();
  return id ? `wa-order:${id}` : undefined;
}
