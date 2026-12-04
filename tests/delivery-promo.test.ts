import test from "node:test";
import assert from "node:assert/strict";
import {
  validateDeliveryDate,
  promoSchema,
  reviewSchema,
  MIN_DELIVERY_LEAD_DAYS,
} from "../src/lib/validators.ts";
import { dhakaDatePlus } from "../src/lib/utils.ts";

/* --------------------------- validateDeliveryDate ---------------------- */

test("today is too soon to deliver", () => {
  const err = validateDeliveryDate(dhakaDatePlus(0));
  assert.ok(err, "same-day delivery must be rejected");
  assert.ok(err!.includes(String(MIN_DELIVERY_LEAD_DAYS)));
});

test("the earliest allowed date (lead days out) passes", () => {
  assert.equal(validateDeliveryDate(dhakaDatePlus(MIN_DELIVERY_LEAD_DAYS)), null);
});

test("a date beyond the 120 day window is rejected", () => {
  const err = validateDeliveryDate(dhakaDatePlus(121));
  assert.ok(err);
  assert.ok(err!.includes("১২০"));
});

test("a date just inside the 120 day window passes", () => {
  assert.equal(validateDeliveryDate(dhakaDatePlus(120)), null);
});

test("a malformed date string is rejected instead of throwing", () => {
  assert.ok(validateDeliveryDate("not-a-date"));
  assert.ok(validateDeliveryDate(""));
  assert.ok(validateDeliveryDate("2026-13-45"));
});

/* ------------------------------- promoSchema --------------------------- */

test("a valid percent-off promo passes", () => {
  const parsed = promoSchema.safeParse({
    code: "EID10",
    percent: 10,
    min_order: 500,
    max_discount: 200,
    usage_limit: 50,
    is_active: true,
  });
  assert.ok(parsed.success);
});

test("promo percent must be between 1 and 100", () => {
  assert.ok(!promoSchema.safeParse({ code: "X10", percent: 0 }).success);
  assert.ok(!promoSchema.safeParse({ code: "X10", percent: 101 }).success);
  assert.ok(promoSchema.safeParse({ code: "X10", percent: 100 }).success);
});

test("promo code must be at least 3 characters", () => {
  assert.ok(!promoSchema.safeParse({ code: "AB", percent: 10 }).success);
  assert.ok(promoSchema.safeParse({ code: "ABC", percent: 10 }).success);
});

test("promo percent must be a whole number", () => {
  assert.ok(!promoSchema.safeParse({ code: "HALF", percent: 12.5 }).success);
});

test("promoSchema fills shop-safe defaults for optional caps", () => {
  const parsed = promoSchema.safeParse({ code: "WELCOME", percent: 15 });
  assert.ok(parsed.success);
  if (parsed.success) {
    assert.equal(parsed.data.min_order, 0);
    assert.equal(parsed.data.max_discount, 0);
    assert.equal(parsed.data.usage_limit, 100);
    assert.equal(parsed.data.is_active, true);
  }
});

/* ------------------------------ reviewSchema --------------------------- */

test("a well formed review passes", () => {
  const parsed = reviewSchema.safeParse({
    order_id: "SC-1001",
    customer_name: "Rahat",
    rating: 5,
    comment: "খুব সুন্দর কেক ছিল!",
  });
  assert.ok(parsed.success);
});

test("rating outside 1-5 is rejected with the Bengali message", () => {
  const base = { order_id: "SC-1001", customer_name: "Rahat", comment: "nice cake delivery" };
  const low = reviewSchema.safeParse({ ...base, rating: 0 });
  const high = reviewSchema.safeParse({ ...base, rating: 6 });
  assert.ok(!low.success);
  assert.ok(!high.success);
  assert.equal(low.error?.issues[0]?.message, "১-৫ স্টার দিন");
});

test("a fractional star rating is rejected", () => {
  const parsed = reviewSchema.safeParse({
    order_id: "SC-1001",
    customer_name: "Rahat",
    rating: 4.5,
    comment: "very good cake yes",
  });
  assert.ok(!parsed.success);
});

test("a review comment under 3 characters is rejected", () => {
  const parsed = reviewSchema.safeParse({
    order_id: "SC-1001",
    customer_name: "Rahat",
    rating: 5,
    comment: "ok",
  });
  assert.ok(!parsed.success);
  assert.equal(parsed.error?.issues[0]?.message, "কমপক্ষে ৩ অক্ষর লিখুন");
});

test("reviewSchema trims the customer name and comment", () => {
  const parsed = reviewSchema.safeParse({
    order_id: "SC-1001",
    customer_name: "  Rahat  ",
    rating: 4,
    comment: "  দারুণ ছিল  ",
  });
  assert.ok(parsed.success);
  if (parsed.success) {
    assert.equal(parsed.data.customer_name, "Rahat");
    assert.equal(parsed.data.comment, "দারুণ ছিল");
  }
});
