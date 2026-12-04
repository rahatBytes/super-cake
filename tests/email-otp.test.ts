import test from "node:test";
import assert from "node:assert/strict";
import { generateEmailOtp, hashEmailOtp } from "../src/lib/email.ts";

test("a generated email OTP is exactly six digits", () => {
  for (let i = 0; i < 50; i++) {
    const otp = generateEmailOtp();
    assert.match(otp, /^\d{6}$/, "OTP must be zero-padded to six digits");
  }
});

test("small random values keep their leading zeros", () => {
  // Math.random() can return 0, which must still produce "000000".
  const original = Math.random;
  try {
    Math.random = () => 0;
    assert.equal(generateEmailOtp(), "000000");
    Math.random = () => 0.000123;
    assert.equal(generateEmailOtp(), "000123");
  } finally {
    Math.random = original;
  }
});

test("hashing the same code twice gives the same digest", () => {
  assert.equal(hashEmailOtp("123456"), hashEmailOtp("123456"));
});

test("hashing ignores surrounding whitespace", () => {
  assert.equal(hashEmailOtp("123456"), hashEmailOtp("  123456  "));
});

test("different codes hash differently", () => {
  assert.notEqual(hashEmailOtp("123456"), hashEmailOtp("123457"));
});

test("the hash is a hex digest, not the code itself", () => {
  const hash = hashEmailOtp("123456");
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.notEqual(hash, "123456");
});

test("changing OTP_SECRET changes the hash", () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = env.OTP_SECRET;
  try {
    env.OTP_SECRET = "a-unique-secret-for-this-test-case";
    const scoped = hashEmailOtp("123456");
    delete env.OTP_SECRET;
    const fallback = hashEmailOtp("123456");
    assert.notEqual(scoped, fallback, "the hash must follow OTP_SECRET");
  } finally {
    if (saved === undefined) delete env.OTP_SECRET;
    else env.OTP_SECRET = saved;
  }
});
