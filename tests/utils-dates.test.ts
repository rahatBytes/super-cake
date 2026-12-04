import test from "node:test";
import assert from "node:assert/strict";
import {
  ORDER_NO_RE,
  addDateDays,
  dateOnlyUtc,
  dhakaDatePlus,
  dhakaDateString,
  dhakaStamp,
  generateCode,
  generateOrderNo,
  phoneDigits,
  phoneKey,
  toE164,
  uid,
  waLink,
} from "../src/lib/utils.ts";

/* -------------------------------- dates -------------------------------- */

test("dateOnlyUtc parses a real calendar date at UTC midnight", () => {
  assert.equal(dateOnlyUtc("2026-03-01"), Date.UTC(2026, 2, 1));
});

test("dateOnlyUtc rejects impossible dates instead of rolling them over", () => {
  assert.equal(dateOnlyUtc("2026-02-30"), null, "February never has 30 days");
  assert.equal(dateOnlyUtc("2026-13-01"), null, "month 13 does not exist");
  assert.equal(dateOnlyUtc("2026-00-10"), null, "month 0 does not exist");
});

test("dateOnlyUtc rejects malformed strings", () => {
  assert.equal(dateOnlyUtc(""), null);
  assert.equal(dateOnlyUtc("01-03-2026"), null, "wrong format must not parse");
  assert.equal(dateOnlyUtc("2026-3-1"), null, "unpadded format must not parse");
});

test("dateOnlyUtc honours leap years", () => {
  assert.notEqual(dateOnlyUtc("2024-02-29"), null, "2024 is a leap year");
  assert.equal(dateOnlyUtc("2026-02-29"), null, "2026 is not");
});

test("addDateDays crosses month and year boundaries", () => {
  assert.equal(addDateDays("2026-01-31", 1), "2026-02-01");
  assert.equal(addDateDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDateDays("2026-03-01", -1), "2026-02-28");
});

test("dhakaDatePlus moves n days forward from today", () => {
  const today = dhakaDateString();
  assert.equal(dhakaDatePlus(2), addDateDays(today, 2));
  assert.equal(dhakaDatePlus(0), today);
});

test("dhakaDateString renders YYYY-MM-DD", () => {
  assert.match(dhakaDateString(new Date("2026-06-15T12:00:00Z")), /^\d{4}-\d{2}-\d{2}$/);
});

test("dhakaStamp renders the six digit YYMMDD order stamp", () => {
  // 18:00 UTC is already midnight in Dhaka (UTC+6), so the date rolls over.
  assert.equal(dhakaStamp(new Date("2026-06-15T18:00:00Z")), "260616");
  assert.equal(dhakaStamp(new Date("2026-06-15T12:00:00Z")), "260615");
});

/* ------------------------------ order ids ------------------------------ */

test("generateOrderNo matches the canonical SC-YYMMDD-SUFFIX shape", () => {
  const orderNo = generateOrderNo(new Date("2026-06-15T12:00:00Z"));
  assert.match(orderNo, ORDER_NO_RE);
  assert.ok(orderNo.startsWith("SC-260615-"), orderNo);
});

test("generated order numbers are unique enough to never collide", () => {
  const seen = new Set(Array.from({ length: 500 }, () => generateOrderNo()));
  assert.equal(seen.size, 500, "two orders sharing an id would lose one");
});

test("generateCode honours the requested length", () => {
  assert.equal(generateCode().length, 8);
  assert.equal(generateCode(12).length, 12);
  assert.match(generateCode(16), /^[A-Z0-9]+$/);
});

test("uid prefixes the generated identifier", () => {
  const id = uid("tmp");
  assert.ok(id.startsWith("tmp_"), id);
  assert.ok(uid().startsWith("id_"));
});

/* -------------------------------- phones ------------------------------- */

test("phoneDigits strips every non-digit character", () => {
  assert.equal(phoneDigits("+880 (17) 123-4567"), "880171234567");
  assert.equal(phoneDigits("01712"), "01712");
});

test("phoneKey keeps the stable last-10-digit identity", () => {
  assert.equal(phoneKey("01712345678"), "1712345678", "leading 0 falls outside the last 10");
  assert.equal(phoneKey("1712345678"), "1712345678");
  assert.equal(phoneKey("8801712345678"), "1712345678");
});

test("phoneKey makes a local and an international form of the same number equal", () => {
  assert.equal(phoneKey("01712345678"), phoneKey("+8801712345678"));
});

test("toE164 normalises local and 00-prefixed numbers", () => {
  assert.equal(toE164("01712345678"), "8801712345678");
  assert.equal(toE164("008801712345678"), "8801712345678");
  assert.equal(toE164("8801712345678"), "8801712345678");
});

test("waLink builds a wa.me URL with an encoded message", () => {
  const link = waLink("01712345678", "আমি অর্ডার করতে চাই");
  assert.ok(link.startsWith("https://wa.me/8801712345678?text="));
  assert.ok(!link.includes(" "), "raw spaces would break the URL");
  assert.ok(decodeURIComponent(link.split("text=")[1]).includes("অর্ডার"));
});
