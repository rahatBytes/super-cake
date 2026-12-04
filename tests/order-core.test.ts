import test from "node:test";
import assert from "node:assert/strict";
import {
  isDraftComplete,
  nextDraftStep,
  orderIdempotencyKey,
  priceFor,
} from "../src/lib/whatsapp/order-core.ts";
import type { Cake } from "../src/lib/types.ts";

function cake(overrides: Partial<Cake> = {}): Cake {
  return {
    id: "cake-1",
    name: "Chocolate Truffle",
    slug: "chocolate-truffle",
    description: "",
    base_price: 900,
    category: "Chocolate",
    occasion: [],
    flavor: "Chocolate Truffle",
    image_urls: [],
    is_active: true,
    stock: 5,
    sizes: [
      { weight: 0.5, price: 700, is_available: true },
      { weight: 1, price: 900, is_available: true },
      { weight: 2, price: 1700, is_available: false },
    ],
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  } as unknown as Cake;
}

test("an empty confirm tap asks for the customer's name first", () => {
  assert.equal(nextDraftStep({}), "name");
});

test("the gate walks name → phone → address → date → confirm", () => {
  assert.equal(nextDraftStep({ name: "রানা" }), "phone");
  assert.equal(nextDraftStep({ name: "রানা", phone: "8801712345678" }), "address");
  assert.equal(
    nextDraftStep({ name: "রানা", phone: "8801712345678", address: "ধানমন্ডি" }),
    "date",
  );
  assert.equal(
    nextDraftStep({
      name: "রানা",
      phone: "8801712345678",
      address: "ধানমন্ডি",
      deliveryDate: "2026-12-05",
    }),
    "confirm",
  );
});

test("blank or whitespace-only details do not pass the gate", () => {
  assert.equal(nextDraftStep({ name: "   ", phone: "8801712345678" }), "name");
  assert.equal(
    nextDraftStep({
      name: "রানা",
      phone: "8801712345678",
      address: "  ",
      deliveryDate: "2026-12-05",
    }),
    "address",
  );
});

test("isDraftComplete is true only for a fully detailed draft", () => {
  assert.equal(isDraftComplete({ name: "রানা" }), false);
  assert.equal(
    isDraftComplete({
      name: "রানা",
      phone: "8801712345678",
      address: "ধানমন্ডি",
      deliveryDate: "2026-12-05",
    }),
    true,
  );
});

test("a stale confirm without details never reaches 'confirm'", () => {
  // This is the bug class the gate exists for: the button alone must not
  // create an order with an address that was never supplied.
  assert.notEqual(nextDraftStep({ phone: "8801712345678" }), "confirm");
});

test("prices the chosen size from its own row", () => {
  assert.deepEqual(priceFor(cake(), 1), { unitPrice: 900, weight: 1 });
});

test("falls back to the base price when the chosen size is unavailable", () => {
  assert.deepEqual(priceFor(cake(), 2), { unitPrice: 900 });
  assert.deepEqual(priceFor(cake(), 5), { unitPrice: 900 });
});

test("without a weight it uses the base price and the smallest available size", () => {
  assert.deepEqual(priceFor(cake()), { unitPrice: 900, weight: 0.5 });
});

test("a cake without size rows still prices from its base price", () => {
  assert.deepEqual(priceFor({ ...cake(), sizes: [] }), { unitPrice: 900, weight: undefined });
});

test("a Meta retry resolves to the same idempotency key", () => {
  assert.equal(orderIdempotencyKey("wamid.ABC"), "wa-order:wamid.ABC");
  assert.equal(orderIdempotencyKey("wamid.ABC"), orderIdempotencyKey("wamid.ABC"));
});

test("no message id means no idempotency key", () => {
  assert.equal(orderIdempotencyKey(undefined), undefined);
  assert.equal(orderIdempotencyKey("  "), undefined);
});
