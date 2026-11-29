import test from "node:test";
import assert from "node:assert/strict";
import {
  SERVICE_WINDOW_MS,
  isWithinServiceWindow,
} from "../src/lib/whatsapp/window-core.ts";

const NOW = Date.parse("2026-11-29T12:00:00.000Z");

test("a message just received opens the window", () => {
  assert.equal(isWithinServiceWindow(new Date(NOW - 1_000).toISOString(), NOW), true);
});

test("the window is open right up to the 24h boundary", () => {
  assert.equal(isWithinServiceWindow(NOW - SERVICE_WINDOW_MS + 1, NOW), true);
  assert.equal(isWithinServiceWindow(NOW - SERVICE_WINDOW_MS, NOW), false);
  assert.equal(isWithinServiceWindow(NOW - SERVICE_WINDOW_MS - 1, NOW), false);
});

test("a message from yesterday afternoon is outside the window", () => {
  assert.equal(isWithinServiceWindow(new Date(NOW - 30 * 3600_000).toISOString(), NOW), false);
});

test("accepts epoch millis as well as ISO strings", () => {
  assert.equal(isWithinServiceWindow(NOW - 60_000, NOW), true);
});

test("missing, empty or unparseable timestamps mean 'closed'", () => {
  assert.equal(isWithinServiceWindow(undefined, NOW), false);
  assert.equal(isWithinServiceWindow(null, NOW), false);
  assert.equal(isWithinServiceWindow("", NOW), false);
  assert.equal(isWithinServiceWindow("not a date", NOW), false);
});
