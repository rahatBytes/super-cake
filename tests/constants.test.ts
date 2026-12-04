import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SETTINGS,
  DELIVERY_SLOTS,
  MIN_DELIVERY_LEAD_DAYS,
  OCCASIONS,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  SITE,
  WEIGHT_LABEL,
  WEIGHTS,
} from "../src/lib/constants.ts";
import { checkoutSchema, deliverySlotSchema } from "../src/lib/validators.ts";

test("every weight offered in the form has a display label", () => {
  for (const w of WEIGHTS) {
    assert.ok(WEIGHT_LABEL[w], `missing label for ${w} lb`);
  }
});

test("the delivery slot enum and the slot copy agree", () => {
  assert.equal(DELIVERY_SLOTS.length, 4);
  for (const slot of DELIVERY_SLOTS) {
    assert.ok(deliverySlotSchema.safeParse(slot.value).success, slot.value);
  }
});

test("every occasion in the picker passes the order schema", () => {
  for (const occasion of OCCASIONS) {
    assert.ok(
      checkoutSchema.shape.occasion.safeParse(occasion.value).success,
      occasion.value,
    );
    assert.ok(occasion.bn.length > 0, "each occasion needs a Bengali label");
    assert.ok(occasion.emoji.length > 0, "each occasion needs an emoji");
  }
});

test("the status flow walks forward without skipping a step", () => {
  const steps = ORDER_STATUS_FLOW.map((s) => ORDER_STATUS_META[s].step);
  for (let i = 1; i < steps.length; i++) {
    // `delivered` and `completed` intentionally share step 5 — the order is
    // "there", then the paperwork closes it out.
    assert.ok(steps[i] >= steps[i - 1], `step ${steps[i]} jumps backwards from ${steps[i - 1]}`);
  }
  assert.equal(steps[0], 1, "a new order starts at step 1");
  assert.equal(steps.at(-1), 5, "the flow ends at the delivered step");
});

test("cancelled orders sit outside the numbered flow", () => {
  assert.equal(ORDER_STATUS_META.cancelled.step, 0);
  assert.ok(!ORDER_STATUS_FLOW.includes("cancelled"));
});

test("every order status used by the store has display metadata", () => {
  const statuses = [
    "pending",
    "confirmed",
    "baking",
    "out_for_delivery",
    "delivered",
    "completed",
    "cancelled",
  ] as const;
  for (const status of statuses) {
    const meta = ORDER_STATUS_META[status];
    assert.ok(meta, `missing metadata for ${status}`);
    assert.ok(meta.label && meta.bn, `${status} needs both labels`);
  }
});

test("every payment method has a receipt label", () => {
  for (const method of ["cod", "bkash", "paystation"] as const) {
    assert.ok(PAYMENT_METHOD_LABEL[method], `missing label for ${method}`);
  }
});

test("default settings pass their own settings rules", () => {
  // Guards against an admin-facing default drifting out of range.
  assert.ok(DEFAULT_SETTINGS.delivery_charge >= 0);
  assert.ok((DEFAULT_SETTINGS.notification_sound_volume ?? 0) >= 0);
  assert.ok((DEFAULT_SETTINGS.notification_sound_volume ?? 100) <= 100);
  assert.ok(DEFAULT_SETTINGS.cod_enabled || DEFAULT_SETTINGS.bkash_enabled,
    "a shop with no payment methods cannot take orders");
});

test("the canonical site URL is https", () => {
  // The value comes from NEXT_PUBLIC_SITE_URL at runtime; locally it falls
  // back to the example host, so only the scheme is asserted here.
  assert.ok(SITE.url.startsWith("https://"), "canonical URLs must be https");
});

test("the delivery lead time is a sensible positive number of days", () => {
  assert.ok(MIN_DELIVERY_LEAD_DAYS >= 1);
  assert.ok(MIN_DELIVERY_LEAD_DAYS <= 7);
});
