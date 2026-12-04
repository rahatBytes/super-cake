import test from "node:test";
import assert from "node:assert/strict";
import {
  phoneSchema,
  emailSchema,
  optionalEmailSchema,
  passwordSchema,
  trxIdSchema,
  otpVerifySchema,
} from "../src/lib/validators.ts";

/* ------------------------------ phoneSchema ---------------------------- */

test("a plain Bangladeshi mobile number passes phoneSchema", () => {
  assert.ok(phoneSchema.safeParse("01712345678").success);
});

test("phoneSchema trims surrounding whitespace before validating", () => {
  const parsed = phoneSchema.safeParse("  01712345678  ");
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "01712345678");
});

test("formatted numbers with +, dashes, spaces and parens are accepted", () => {
  assert.ok(phoneSchema.safeParse("+880-1712-345678").success);
  assert.ok(phoneSchema.safeParse("(0171) 234-5678").success);
});

test("letters in a phone number are rejected with the Bengali message", () => {
  const parsed = phoneSchema.safeParse("01712abcd78");
  assert.ok(!parsed.success);
  assert.equal(parsed.error?.issues[0]?.message, "সঠিক ফোন নম্বর দিন");
});

test("a number too short to be a real phone is rejected", () => {
  assert.ok(!phoneSchema.safeParse("017123").success);
});

test("an empty phone is rejected", () => {
  assert.ok(!phoneSchema.safeParse("").success);
});

/* ------------------------------ emailSchema ---------------------------- */

test("emailSchema lowercases the address it accepts", () => {
  const parsed = emailSchema.safeParse("  Customer@Example.COM  ");
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "customer@example.com");
});

test("an obviously invalid email is rejected with the Bengali message", () => {
  const parsed = emailSchema.safeParse("not-an-email");
  assert.ok(!parsed.success);
  assert.equal(parsed.error?.issues[0]?.message, "সঠিক ইমেইল দিন");
});

test("optionalEmailSchema treats an empty string as 'no email'", () => {
  const parsed = optionalEmailSchema.safeParse("");
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "");
});

test("optionalEmailSchema still normalises a provided address", () => {
  const parsed = optionalEmailSchema.safeParse("USER@Site.ORG");
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "user@site.org");
});

test("optionalEmailSchema accepts being omitted entirely", () => {
  const parsed = optionalEmailSchema.safeParse(undefined);
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "");
});

/* ----------------------------- passwordSchema -------------------------- */

test("passwordSchema accepts exactly 8 characters", () => {
  assert.ok(passwordSchema.safeParse("12345678").success);
});

test("passwordSchema rejects 7 characters with the Bengali message", () => {
  const parsed = passwordSchema.safeParse("1234567");
  assert.ok(!parsed.success);
  assert.equal(parsed.error?.issues[0]?.message, "পাসওয়ার্ড অন্তত ৮ অক্ষর হতে হবে");
});

test("passwordSchema rejects anything over 128 characters", () => {
  assert.ok(!passwordSchema.safeParse("a".repeat(129)).success);
  assert.ok(passwordSchema.safeParse("a".repeat(128)).success);
});

/* ------------------------------ trxIdSchema ---------------------------- */

test("trxIdSchema uppercases a lower-case transaction id", () => {
  const parsed = trxIdSchema.safeParse("abc12345");
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "ABC12345");
});

test("trxIdSchema trims before testing the shape", () => {
  const parsed = trxIdSchema.safeParse("  TRX998877  ");
  assert.ok(parsed.success);
  assert.equal(parsed.success && parsed.data, "TRX998877");
});

test("trxIdSchema rejects ids outside the 8-20 character window", () => {
  assert.ok(!trxIdSchema.safeParse("ABC1234").success, "7 chars is too short");
  assert.ok(!trxIdSchema.safeParse("A".repeat(21)).success, "21 chars is too long");
});

test("trxIdSchema rejects punctuation and spaces inside the id", () => {
  assert.ok(!trxIdSchema.safeParse("ABC123 45").success);
  assert.ok(!trxIdSchema.safeParse("ABC-23456").success);
});

/* ----------------------------- otpVerifySchema ------------------------- */

test("otpVerifySchema accepts a six digit code", () => {
  assert.ok(otpVerifySchema.safeParse({ phone: "01712345678", code: "123456" }).success);
});

test("otpVerifySchema rejects codes that are not six digits", () => {
  assert.ok(!otpVerifySchema.safeParse({ phone: "01712345678", code: "12345" }).success);
  assert.ok(!otpVerifySchema.safeParse({ phone: "01712345678", code: "1234567" }).success);
  assert.ok(!otpVerifySchema.safeParse({ phone: "01712345678", code: "abcdef" }).success);
});

test("otpVerifySchema trims a code pasted with whitespace", () => {
  assert.ok(otpVerifySchema.safeParse({ phone: "01712345678", code: " 123456 " }).success);
});
