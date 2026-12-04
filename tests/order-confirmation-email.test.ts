import test from "node:test";
import assert from "node:assert/strict";
import {
  notifyOrderConfirmationEmail,
  sendOrderConfirmationEmail,
} from "../src/lib/email.ts";
import type { Order } from "../src/lib/types.ts";

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: "ord-1",
    order_no: "SC-260101-0001",
    customer_name: "রানা",
    phone: "01712345678",
    occasion: "Birthday",
    items: [
      { cake_id: "cake-1", name: "Chocolate Truffle", slug: "chocolate-truffle", unit_price: 900, quantity: 2 },
    ],
    address: "House 12, Road 3, Dhanmondi",
    delivery_date: "2026-01-05",
    total: 1800,
    payment_method: "cod",
    status: "pending",
    ...overrides,
  } as unknown as Order;
}

test("checkout without an email skips instead of throwing", async () => {
  const res = await notifyOrderConfirmationEmail(order({ email: undefined }));
  assert.equal(res.ok, false);
  assert.equal(res.error, "skipped");
});

test("a blank or whitespace email is treated as missing", async () => {
  for (const email of ["", "   "]) {
    const res = await notifyOrderConfirmationEmail(order({ email }));
    assert.equal(res.error, "skipped", `email ${JSON.stringify(email)} must not be sent`);
  }
});

test("an order with no items still produces a result", async () => {
  const res = await notifyOrderConfirmationEmail(order({ email: "a@b.com", items: [] }));
  assert.equal(typeof res.ok, "boolean");
});

test("sending without RESEND_API_KEY reports not_configured", async () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = env.RESEND_API_KEY;
  try {
    delete env.RESEND_API_KEY;
    const res = await sendOrderConfirmationEmail("a@b.com", "SC-1", 900, "Cake × 1", "2026-01-05");
    assert.equal(res.ok, false);
    assert.equal(res.error, "not_configured");
  } finally {
    if (saved !== undefined) env.RESEND_API_KEY = saved;
  }
});
