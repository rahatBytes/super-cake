import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";

test("hashPassword returns a scrypt scheme string with salt and hash", () => {
  const stored = hashPassword("secret-pass-1");
  const [scheme, salt, hash] = stored.split("$");
  assert.equal(scheme, "scrypt");
  assert.equal(salt.length, 32, "16 random bytes rendered as hex");
  assert.equal(hash.length, 128, "64 derived bytes rendered as hex");
});

test("the same password hashes differently every time (random salt)", () => {
  const a = hashPassword("secret-pass-1");
  const b = hashPassword("secret-pass-1");
  assert.notEqual(a, b, "reused salt would leak password equality");
});

test("verifyPassword accepts the original password", () => {
  const stored = hashPassword("secret-pass-1");
  assert.ok(verifyPassword("secret-pass-1", stored));
});

test("verifyPassword rejects a wrong password", () => {
  const stored = hashPassword("secret-pass-1");
  assert.ok(!verifyPassword("secret-pass-2", stored));
});

test("verifyPassword returns false for a corrupted stored string instead of throwing", () => {
  assert.ok(!verifyPassword("anything", "not-a-hash"));
  assert.ok(!verifyPassword("anything", "bcrypt$abc$def"));
  assert.ok(!verifyPassword("anything", "scrypt$$"));
  assert.ok(!verifyPassword("anything", ""));
});

test("verifyPassword rejects an empty password against a real hash", () => {
  const stored = hashPassword("secret-pass-1");
  assert.ok(!verifyPassword("", stored));
});

test("unicode passwords round-trip through hash and verify", () => {
  const stored = hashPassword("গোপন-পাসওয়ার্ড-২০২৬");
  assert.ok(verifyPassword("গোপন-পাসওয়ার্ড-২০২৬", stored));
  assert.ok(!verifyPassword("গোপন-পাসওয়ার্ড-২০২৭", stored));
});
