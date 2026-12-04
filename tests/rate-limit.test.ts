import test from "node:test";
import assert from "node:assert/strict";
import { rateLimit, clientIp } from "../src/lib/rate-limit.ts";

// Each test uses its own key: the limiter keeps module-level state, so
// sharing a key would make the suite order-dependent.

test("the first hit on a fresh key is allowed and reports the full budget", () => {
  const res = rateLimit("t1:fresh", 3, 60_000);
  assert.ok(res.ok);
  assert.equal(res.remaining, 2);
  assert.equal(res.retryAfterSeconds, 60);
});

test("hits count down until the limit is exhausted", () => {
  const key = "t2:countdown";
  assert.equal(rateLimit(key, 3, 60_000).remaining, 2);
  assert.equal(rateLimit(key, 3, 60_000).remaining, 1);
  const third = rateLimit(key, 3, 60_000);
  assert.ok(third.ok);
  assert.equal(third.remaining, 0);
});

test("one hit past the limit is denied with a retry hint", () => {
  const key = "t3:deny";
  rateLimit(key, 2, 60_000);
  rateLimit(key, 2, 60_000);
  const denied = rateLimit(key, 2, 60_000);
  assert.ok(!denied.ok);
  assert.equal(denied.remaining, 0);
  assert.ok(denied.retryAfterSeconds >= 1);
});

test("separate keys do not share a budget", () => {
  rateLimit("t4:other-a", 1, 60_000);
  const res = rateLimit("t4:other-b", 1, 60_000);
  assert.ok(res.ok, "one caller must not exhaust another caller's bucket");
});

test("an expired window resets the bucket to a full budget", () => {
  const key = "t5:expire";
  const limit = 2;
  // A negative window makes resetAt land in the past, so the very next
  // call sees an expired bucket and starts over.
  rateLimit(key, limit, -1);
  const res = rateLimit(key, limit, 60_000);
  assert.ok(res.ok);
  assert.equal(res.remaining, limit - 1);
});

test("clientIp reads the first entry of x-forwarded-for", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
  assert.equal(clientIp(headers), "203.0.113.7");
});

test("clientIp falls back to x-real-ip then to 'unknown'", () => {
  assert.equal(clientIp(new Headers({ "x-real-ip": "198.51.100.2" })), "198.51.100.2");
  assert.equal(clientIp(new Headers()), "unknown");
});

test("clientIp trims whitespace around the forwarded address", () => {
  const headers = new Headers({ "x-forwarded-for": "  203.0.113.9  " });
  assert.equal(clientIp(headers), "203.0.113.9");
});
