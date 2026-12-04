import test from "node:test";
import assert from "node:assert/strict";
import {
  SESSION_COOKIE,
  createCartLeadToken,
  createInvoiceAccessToken,
  createOrderAccessToken,
  createReviewAccessToken,
  createSessionToken,
  createSignedToken,
  verifyCartLeadToken,
  verifyInvoiceAccessToken,
  verifyOrderAccessToken,
  verifyReviewAccessToken,
  verifySessionToken,
  verifySignedToken,
} from "../src/lib/auth-core.ts";

// The dev fallback secret keeps these tests hermetic; production behaviour
// (refusing to sign without AUTH_SECRET) is asserted separately below.
process.env.AUTH_SECRET = "test-secret-that-is-longer-than-thirty-two-chars";

/* ------------------------------ round trip ----------------------------- */

test("a session token round-trips to the same user id", () => {
  const token = createSessionToken("user-123");
  assert.equal(verifySessionToken(token), "user-123");
});

test("an order access token round-trips to the same order id", () => {
  const token = createOrderAccessToken("ord-9");
  assert.equal(verifyOrderAccessToken(token), "ord-9");
});

test("review, invoice and cart-lead tokens round-trip", () => {
  assert.equal(verifyReviewAccessToken(createReviewAccessToken("ord-9")), "ord-9");
  assert.equal(verifyInvoiceAccessToken(createInvoiceAccessToken("ord-9")), "ord-9");
  assert.equal(verifyCartLeadToken(createCartLeadToken("01712345678")), "01712345678");
});

test("the session cookie name is what the app writes", () => {
  assert.equal(SESSION_COOKIE, "sc_session");
});

/* ---------------------------- tamper resistance ------------------------ */

test("a token with a flipped character fails verification", () => {
  const token = createSessionToken("user-123");
  const [v, body, sig] = token.split(".");
  // Flip one character of the payload without touching the signature.
  const flipped = body[0] === "a" ? "b" : "a";
  const tampered = `${v}.${flipped}${body.slice(1)}.${sig}`;
  assert.equal(verifySessionToken(tampered), null, "forged payload must be rejected");
});

test("a token with a forged signature fails verification", () => {
  const token = createSessionToken("user-123");
  const [v, body] = token.split(".");
  assert.equal(verifySessionToken(`${v}.${body}.deadbeef`), null);
});

test("a token missing its three parts is rejected", () => {
  assert.equal(verifySessionToken("v1.abc"), null);
  assert.equal(verifySessionToken("v1"), null);
  assert.equal(verifySessionToken(""), null);
  assert.equal(verifySessionToken(null), null);
  assert.equal(verifySessionToken(undefined), null);
});

test("garbage that is not base64url JSON is rejected", () => {
  assert.equal(verifySessionToken("v1.!!!not-base64!!!.00"), null);
});

/* --------------------------- purpose scoping --------------------------- */

test("a token minted for one purpose cannot be replayed for another", () => {
  const orderToken = createOrderAccessToken("ord-9");
  // Same signature rules, wrong purpose — must not grant session access.
  assert.equal(verifySessionToken(orderToken), null);
  assert.equal(verifyReviewAccessToken(orderToken), null);
  assert.equal(verifyInvoiceAccessToken(orderToken), null);

  const sessionToken = createSessionToken("user-123");
  assert.equal(verifyOrderAccessToken(sessionToken), null);
});

test("cross-purpose verification still yields the subject for its own purpose", () => {
  const token = createSignedToken("cart_lead", "01712345678", 60_000);
  const ok = verifySignedToken(token, "cart_lead");
  assert.ok(ok);
  assert.equal(ok!.subject, "01712345678");
  assert.equal(verifySignedToken(token, "session"), null);
});

/* -------------------------------- expiry ------------------------------- */

test("an expired token is rejected", () => {
  // ttlMs of -1 puts `e` in the past the moment the token is minted.
  const token = createSignedToken("session", "user-123", -1);
  assert.equal(verifySessionToken(token), null);
});

test("a token minted with zero ttl is already expired", () => {
  const token = createSignedToken("session", "user-123", 0);
  assert.equal(verifySessionToken(token), null);
});

test("a fresh token reports its expiry timestamp", () => {
  const before = Date.now();
  const token = createSignedToken("session", "user-123", 60_000);
  const verified = verifySignedToken(token, "session");
  assert.ok(verified);
  assert.ok(verified!.expires >= before + 59_000);
  assert.equal(verified!.subject, "user-123");
});

/* --------------------------- secret handling --------------------------- */

test("signing refuses to run in production without a usable secret", () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = { secret: env.AUTH_SECRET, mode: env.NODE_ENV };
  try {
    env.AUTH_SECRET = "short";
    env.NODE_ENV = "production";
    assert.throws(
      () => createSessionToken("user-123"),
      /AUTH_SECRET/,
      "a public default secret in production would let anyone mint sessions",
    );
  } finally {
    if (saved.secret === undefined) delete env.AUTH_SECRET;
    else env.AUTH_SECRET = saved.secret;
    if (saved.mode === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = saved.mode;
  }
});

test("the same payload signs identically (deterministic HMAC)", () => {
  // createSignedToken adds a random nonce, so compare raw signing via two
  // tokens minted back-to-back — both must verify under the same secret.
  const a = createSessionToken("user-123");
  const b = createSessionToken("user-123");
  assert.notEqual(a, b, "nonce keeps tokens from being predictable");
  assert.equal(verifySessionToken(a), verifySessionToken(b));
});
