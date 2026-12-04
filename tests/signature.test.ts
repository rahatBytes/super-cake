import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyMetaSignature } from "../src/lib/whatsapp/signature.ts";

const SECRET = "super-cake-app-secret-for-tests";

function sign(raw: string, secret = SECRET): string {
  return `sha256=${createHmac("sha256", secret).update(raw, "utf8").digest("hex")}`;
}

test("a correctly signed body is accepted", () => {
  const raw = JSON.stringify({ object: "page", entry: [] });
  assert.equal(verifyMetaSignature(raw, sign(raw), SECRET), true);
});

test("a body signed with a different app secret is rejected", () => {
  const raw = JSON.stringify({ hello: "world" });
  assert.equal(verifyMetaSignature(raw, sign(raw, "someone-elses-secret"), SECRET), false);
});

test("a tampered body no longer matches its signature", () => {
  const raw = '{"phone":"01712345678","text":"hi"}';
  const signature = sign(raw);
  const tampered = raw.replace("hi", "hi there");
  assert.equal(verifyMetaSignature(tampered, signature, SECRET), false);
});

test("a missing signature header is rejected", () => {
  assert.equal(verifyMetaSignature("{}", null, SECRET), false);
  assert.equal(verifyMetaSignature("{}", undefined, SECRET), false);
  assert.equal(verifyMetaSignature("{}", "", SECRET), false);
});

test("an empty app secret never validates", () => {
  const raw = "{}";
  assert.equal(verifyMetaSignature(raw, sign(raw), ""), false);
});

test("a signature without the sha256= prefix is rejected", () => {
  const raw = "{}";
  const hex = createHmac("sha256", SECRET).update(raw).digest("hex");
  assert.equal(verifyMetaSignature(raw, hex, SECRET), false);
  assert.equal(verifyMetaSignature(raw, `sha1=${hex}`, SECRET), false);
});

test("malformed digests are rejected before any comparison", () => {
  assert.equal(verifyMetaSignature("{}", "sha256=zz", SECRET), false);
  assert.equal(verifyMetaSignature("{}", "sha256=not-hex-at-all-just-text", SECRET), false);
  // Right shape, wrong length (32 hex chars = MD5-sized).
  assert.equal(verifyMetaSignature("{}", `sha256=${"ab".repeat(32)}`, SECRET), false);
});

test("the comparison is case-insensitive on the hex digest", () => {
  const raw = '{"a":1}';
  const signature = sign(raw);
  const upper = `sha256=${signature.slice(7).toUpperCase()}`;
  assert.equal(verifyMetaSignature(raw, upper, SECRET), true);
});

test("trailing whitespace in the header is tolerated", () => {
  const raw = '{"a":1}';
  assert.equal(verifyMetaSignature(raw, `${sign(raw)}  `, SECRET), true);
});
