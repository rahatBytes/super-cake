import test from "node:test";
import assert from "node:assert/strict";
import {
  isSuccessfulTrxStatus,
  normalizeTrxStatus,
  payStationBaseUrl,
  payStationConfigured,
} from "../src/lib/paystation-core.ts";

/* ------------------------- status normalisation ------------------------ */

test("the documented status spellings map onto the canonical four", () => {
  assert.equal(normalizeTrxStatus("processing"), "processing");
  assert.equal(normalizeTrxStatus("success"), "success");
  assert.equal(normalizeTrxStatus("failed"), "failed");
  assert.equal(normalizeTrxStatus("refund"), "refund");
});

test("the API's real 'successful' spelling still counts as paid", () => {
  // The docs say `success`; the actual API answers `successful`. Missing this
  // mapping left paid orders stuck unsettled.
  assert.equal(normalizeTrxStatus("successful"), "success");
  assert.equal(isSuccessfulTrxStatus("successful"), true);
});

test("IPN-style title case and aliases are recognised", () => {
  assert.equal(normalizeTrxStatus("Success"), "success");
  assert.equal(normalizeTrxStatus("PAID"), "success");
  assert.equal(normalizeTrxStatus("completed"), "success");
  assert.equal(normalizeTrxStatus("pending"), "processing");
  assert.equal(normalizeTrxStatus("initiated"), "processing");
  assert.equal(normalizeTrxStatus("refunded"), "refund");
  assert.equal(normalizeTrxStatus("failure"), "failed");
});

test("surrounding whitespace on a status is ignored", () => {
  assert.equal(normalizeTrxStatus("  successful  "), "success");
});

test("an unknown status maps to undefined — never guessed as success", () => {
  assert.equal(normalizeTrxStatus("weird_new_state"), undefined);
  assert.equal(normalizeTrxStatus(""), undefined);
  assert.equal(normalizeTrxStatus(null), undefined);
  assert.equal(normalizeTrxStatus(undefined), undefined);
  assert.equal(normalizeTrxStatus(42), undefined);
});

test("isSuccessfulTrxStatus is strict — only an explicit success passes", () => {
  assert.equal(isSuccessfulTrxStatus("success"), true);
  assert.equal(isSuccessfulTrxStatus("processing"), false);
  assert.equal(isSuccessfulTrxStatus("failed"), false);
  assert.equal(isSuccessfulTrxStatus("refund"), false);
  assert.equal(isSuccessfulTrxStatus("totally-made-up"), false);
});

/* ----------------------------- endpoint choice ------------------------- */

test("sandbox is the default base URL", () => {
  const saved = { base: process.env.PAYSTATION_BASE_URL, live: process.env.PAYSTATION_LIVE };
  delete process.env.PAYSTATION_BASE_URL;
  delete process.env.PAYSTATION_LIVE;
  try {
    assert.equal(payStationBaseUrl(), "https://sandbox.paystation.com.bd");
    process.env.PAYSTATION_LIVE = "true";
    assert.equal(payStationBaseUrl(), "https://api.paystation.com.bd");
  } finally {
    if (saved.base === undefined) delete process.env.PAYSTATION_BASE_URL;
    else process.env.PAYSTATION_BASE_URL = saved.base;
    if (saved.live === undefined) delete process.env.PAYSTATION_LIVE;
    else process.env.PAYSTATION_LIVE = saved.live;
  }
});

test("an explicit base URL wins over the live flag and drops trailing slashes", () => {
  const saved = { base: process.env.PAYSTATION_BASE_URL, live: process.env.PAYSTATION_LIVE };
  try {
    process.env.PAYSTATION_BASE_URL = "https://custom.gateway.example/";
    process.env.PAYSTATION_LIVE = "true";
    assert.equal(payStationBaseUrl(), "https://custom.gateway.example");
  } finally {
    if (saved.base === undefined) delete process.env.PAYSTATION_BASE_URL;
    else process.env.PAYSTATION_BASE_URL = saved.base;
    if (saved.live === undefined) delete process.env.PAYSTATION_LIVE;
    else process.env.PAYSTATION_LIVE = saved.live;
  }
});

test("payStationConfigured requires both merchant id and password", () => {
  const saved = {
    id: process.env.PAYSTATION_MERCHANT_ID,
    pw: process.env.PAYSTATION_PASSWORD,
  };
  try {
    delete process.env.PAYSTATION_MERCHANT_ID;
    delete process.env.PAYSTATION_PASSWORD;
    assert.equal(payStationConfigured(), false, "no credentials at all");
    process.env.PAYSTATION_MERCHANT_ID = "m1";
    assert.equal(payStationConfigured(), false, "half-configured must not pass");
    process.env.PAYSTATION_PASSWORD = "p1";
    assert.equal(payStationConfigured(), true);
  } finally {
    if (saved.id === undefined) delete process.env.PAYSTATION_MERCHANT_ID;
    else process.env.PAYSTATION_MERCHANT_ID = saved.id;
    if (saved.pw === undefined) delete process.env.PAYSTATION_PASSWORD;
    else process.env.PAYSTATION_PASSWORD = saved.pw;
  }
});
