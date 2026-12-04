import test from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema,
  resetPasswordSchema,
  changePasswordSchema,
  loginSchema,
  trackSchema,
  otpRequestSchema,
} from "../src/lib/validators.ts";

const strongPassword = "cake-shop-2026";

/* ------------------------------ registerSchema ------------------------- */

test("a complete registration payload passes", () => {
  const parsed = registerSchema.safeParse({
    name: "Rahat",
    phone: "01712345678",
    email: "rahat@example.com",
    password: strongPassword,
  });
  assert.ok(parsed.success);
});

test("registration requires a name of at least 2 characters", () => {
  const base = { phone: "01712345678", password: strongPassword };
  assert.ok(!registerSchema.safeParse({ ...base, name: "R" }).success);
  assert.ok(registerSchema.safeParse({ ...base, name: "Ra" }).success);
});

test("registration accepts an empty email (it is optional)", () => {
  const parsed = registerSchema.safeParse({
    name: "Rahat",
    phone: "01712345678",
    email: "",
    password: strongPassword,
  });
  assert.ok(parsed.success);
});

test("registration rejects a short password", () => {
  const parsed = registerSchema.safeParse({
    name: "Rahat",
    phone: "01712345678",
    password: "short1",
  });
  assert.ok(!parsed.success);
});

/* ---------------------------- auth reset flows ------------------------- */

test("resetPasswordSchema rejects mismatched confirm passwords", () => {
  const parsed = resetPasswordSchema.safeParse({
    phone: "01712345678",
    new_password: strongPassword,
    confirm_password: "different-pass",
  });
  assert.ok(!parsed.success);
  assert.equal(parsed.error?.issues[0]?.message, "নতুন পাসওয়ার্ড দুইবার একই লিখুন");
  assert.equal(parsed.error?.issues[0]?.path[0], "confirm_password");
});

test("resetPasswordSchema passes when both passwords match", () => {
  const parsed = resetPasswordSchema.safeParse({
    phone: "01712345678",
    new_password: strongPassword,
    confirm_password: strongPassword,
  });
  assert.ok(parsed.success);
});

test("changePasswordSchema rejects reusing the current password", () => {
  const parsed = changePasswordSchema.safeParse({
    current_password: strongPassword,
    new_password: strongPassword,
    confirm_password: strongPassword,
  });
  assert.ok(!parsed.success);
  assert.equal(parsed.error?.issues[0]?.message, "নতুন পাসওয়ার্ড আগেরটার মতোই — ভিন্ন কিছু দিন");
});

test("changePasswordSchema passes with a genuinely new password", () => {
  const parsed = changePasswordSchema.safeParse({
    current_password: strongPassword,
    new_password: "brand-new-pass",
    confirm_password: "brand-new-pass",
  });
  assert.ok(parsed.success);
});

test("loginSchema requires both identifier and password", () => {
  assert.ok(!loginSchema.safeParse({ identifier: "", password: "x" }).success);
  assert.ok(!loginSchema.safeParse({ identifier: "rahat@example.com", password: "" }).success);
  assert.ok(
    loginSchema.safeParse({ identifier: "rahat@example.com", password: "secret" }).success,
  );
});

test("loginSchema trims the identifier", () => {
  const parsed = loginSchema.safeParse({ identifier: "  01712345678  ", password: "secret" });
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data.identifier, "01712345678");
});

/* --------------------------- track + otp request ----------------------- */

test("trackSchema accepts a normal order id with the phone it was placed with", () => {
  const parsed = trackSchema.safeParse({ order_no: "SC-1001", phone: "01712345678" });
  assert.ok(parsed.success);
});

test("trackSchema rejects an empty order id", () => {
  assert.ok(!trackSchema.safeParse({ order_no: "", phone: "01712345678" }).success);
});

test("otpRequestSchema only allows known verification purposes", () => {
  const base = { phone: "01712345678" };
  assert.ok(otpRequestSchema.safeParse({ ...base, purpose: "register" }).success);
  assert.ok(otpRequestSchema.safeParse({ ...base, purpose: "reset" }).success);
  assert.ok(otpRequestSchema.safeParse({ ...base, purpose: "claim" }).success);
  assert.ok(!otpRequestSchema.safeParse({ ...base, purpose: "login" }).success);
});
