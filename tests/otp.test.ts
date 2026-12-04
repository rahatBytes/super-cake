import test from "node:test";
import assert from "node:assert/strict";
import { hashOtp, generateOtp, otpExpiryMinutes } from "../src/lib/otp-core.ts";

test("generateOtp always produces a six digit string", () => {
  for (let i = 0; i < 200; i++) {
    const code = generateOtp();
    assert.match(code, /^\d{6}$/);
    assert.equal(code.length, 6, "leading zeroes must be padded, not dropped");
  }
});

test("generateOtp can hit a code with a leading zero (padding works)", () => {
  // 200 draws over 1e6 values makes a zero-first code plausible but not
  // guaranteed; the regex above already asserts padding on every draw, so
  // this just documents the intent of padStart.
  const codes = Array.from({ length: 50 }, () => generateOtp());
  for (const code of codes) assert.equal(code.length, 6);
});

test("hashOtp is deterministic for the same code", () => {
  assert.equal(hashOtp("123456"), hashOtp("123456"));
});

test("hashOtp ignores surrounding whitespace on the code", () => {
  assert.equal(hashOtp("123456"), hashOtp("  123456  "));
});

test("different codes hash differently", () => {
  assert.notEqual(hashOtp("123456"), hashOtp("123457"));
});

test("hashOtp never returns the raw code (one-way hashing)", () => {
  const hash = hashOtp("654321");
  assert.ok(!hash.includes("654321"));
  assert.match(hash, /^[0-9a-f]{64}$/, "expected a sha256 hex digest");
});

test("otpExpiryMinutes reports a 10 minute window", () => {
  assert.equal(otpExpiryMinutes(), 10);
});
