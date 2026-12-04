import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyMetaSignature } from "../src/lib/whatsapp/signature.ts";

const SECRET = "test-app-secret";
const BODY = JSON.stringify({
  object: "whatsapp_business_account",
  entry: [{ id: "123", changes: [] }],
});

function sign(raw: string, secret = SECRET): string {
  return `sha256=${createHmac("sha256", secret).update(raw, "utf8").digest("hex")}`;
}

test("accepts a signature Meta would send for the raw body", () => {
  assert.equal(verifyMetaSignature(BODY, sign(BODY), SECRET), true);
});

test("rejects a tampered body, even when the header is well formed", () => {
  const header = sign(BODY);
  const tampered = BODY.replace("123", "124");
  assert.equal(verifyMetaSignature(tampered, header, SECRET), false);
});

test("rejects a signature made with a different app secret", () => {
  assert.equal(verifyMetaSignature(BODY, sign(BODY, "other-secret"), SECRET), false);
});

test("rejects a missing, empty or wrongly prefixed header", () => {
  assert.equal(verifyMetaSignature(BODY, null, SECRET), false);
  assert.equal(verifyMetaSignature(BODY, undefined, SECRET), false);
  assert.equal(verifyMetaSignature(BODY, "", SECRET), false);
  assert.equal(verifyMetaSignature(BODY, sign(BODY).replace("sha256=", ""), SECRET), false);
  assert.equal(verifyMetaSignature(BODY, sign(BODY).replace("sha256=", "sha1="), SECRET), false);
});

test("rejects a non-hex or truncated digest instead of comparing it", () => {
  assert.equal(verifyMetaSignature(BODY, "sha256=not-hex", SECRET), false);
  assert.equal(verifyMetaSignature(BODY, `sha256=${"a".repeat(63)}`, SECRET), false);
  assert.equal(verifyMetaSignature(BODY, `sha256=${"g".repeat(64)}`, SECRET), false);
});

test("never accepts anything when no app secret is configured", () => {
  assert.equal(verifyMetaSignature(BODY, sign(BODY), ""), false);
});

test("is case-insensitive about the hex digest", () => {
  const header = sign(BODY);
  const upper = `sha256=${header.slice("sha256=".length).toUpperCase()}`;
  assert.equal(verifyMetaSignature(BODY, upper, SECRET), true);
});

test("tolerates whitespace Meta's HTTP client may add around the digest", () => {
  assert.equal(verifyMetaSignature(BODY, `  ${sign(BODY)}\n`, SECRET), true);
  assert.equal(verifyMetaSignature(BODY, `sha256=  ${sign(BODY).slice(7)}  `, SECRET), true);
});

test("rejects a bare prefix with no digest at all", () => {
  assert.equal(verifyMetaSignature(BODY, "sha256=", SECRET), false);
});

test("signs a Bengali body as utf-8, the way the raw request arrives", () => {
  const raw = JSON.stringify({ text: "আপনার অর্ডার নিশ্চিত হয়েছে" });
  const header = createHmac("sha256", SECRET).update(raw, "utf8").digest("hex");
  assert.equal(verifyMetaSignature(raw, `sha256=${header}`, SECRET), true);
  // The same bytes read as latin-1 would sign differently — the route must
  // hand over the raw body, not a re-serialised object.
  const misread = Buffer.from(raw, "utf8").toString("latin1");
  const wrong = createHmac("sha256", SECRET).update(misread, "utf8").digest("hex");
  assert.equal(verifyMetaSignature(raw, `sha256=${wrong}`, SECRET), false);
});
