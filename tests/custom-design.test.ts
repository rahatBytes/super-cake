import test from "node:test";
import assert from "node:assert/strict";
import {
  CROWNS,
  EXTRA_TIER_FEE,
  FINISHES,
  SYRUPS,
  SYRUP_VALUES,
  crownLabel,
  crownById,
  customExtras,
  finishForColor,
  finishNameFor,
  getCrownPrice,
  getSyrupPrice,
  getTierFeeValue,
  syrupById,
  syrupLabel,
  tierExtraFee,
  tiersForWeight,
} from "../src/lib/custom-design.ts";

/* ------------------------------ catalogue ------------------------------ */

test("the crown menu always includes a free 'none' option", () => {
  const none = crownById("none");
  assert.ok(none);
  assert.equal(none!.price, 0);
});

test("crown prices in the catalogue match the shipped defaults", () => {
  for (const crown of CROWNS) {
    assert.equal(crown.price, getCrownPrice(crown.id), `${crown.id} price drifted`);
  }
});

test("syrup prices in the catalogue match the shipped defaults", () => {
  for (const syrup of SYRUPS) {
    assert.equal(syrup.price, getSyrupPrice(syrup.id), `${syrup.id} price drifted`);
  }
});

test("the syrup id union and the syrup list stay in sync", () => {
  assert.deepEqual(SYRUPS.map((s) => s.id).sort(), [...SYRUP_VALUES].sort());
});

/* --------------------------- settings overrides ------------------------ */

test("shop settings override the default syrup price", () => {
  assert.equal(getSyrupPrice("honey", { syrup_prices: { honey: 999 } }), 999);
});

test("settings that omit a syrup fall back to the default price", () => {
  assert.equal(getSyrupPrice("honey", { syrup_prices: { rose: 1 } }), 150);
});

test("an unknown syrup id costs 0 rather than NaN", () => {
  assert.equal(getSyrupPrice("dragon"), 0);
  assert.equal(getCrownPrice("unicorn"), 0);
});

test("the tier fee can be re-priced from settings", () => {
  assert.equal(getTierFeeValue(), EXTRA_TIER_FEE);
  assert.equal(getTierFeeValue({ extra_tier_fee: 450 }), 450);
  assert.equal(getTierFeeValue({}), EXTRA_TIER_FEE);
});

/* ----------------------------- tier pricing ---------------------------- */

test("tiersForWeight mirrors the 3D preview's tier steps", () => {
  assert.equal(tiersForWeight(0.5), 1);
  assert.equal(tiersForWeight(1), 1);
  assert.equal(tiersForWeight(2), 2);
  assert.equal(tiersForWeight(3), 3);
  assert.equal(tiersForWeight(4), 4);
  assert.equal(tiersForWeight(5), 4, "above 3 lb caps at 4 tiers");
});

test("choosing exactly the weight-implied tiers costs nothing extra", () => {
  assert.equal(tierExtraFee(3, 3), 0, "a 3 lb cake already includes 3 tiers");
  assert.equal(tierExtraFee(1, 0.5), 0);
});

test("only tiers above the weight baseline are charged", () => {
  // 1 lb implies 1 tier; asking for 3 charges for 2 extra.
  assert.equal(tierExtraFee(3, 1), 2 * EXTRA_TIER_FEE);
});

test("tierExtraFee never returns a negative charge", () => {
  assert.equal(tierExtraFee(1, 5), 0, "fewer tiers than the baseline must not credit money");
});

test("tierExtraFee with no tier choice is free", () => {
  assert.equal(tierExtraFee(undefined, 2), 0);
});

test("tierExtraFee without a weight assumes a single-tier baseline", () => {
  assert.equal(tierExtraFee(3, undefined), 2 * EXTRA_TIER_FEE);
});

/* ----------------------------- customExtras ---------------------------- */

test("customExtras of nothing is 0", () => {
  assert.equal(customExtras(null, 2), 0);
  assert.equal(customExtras(undefined, 2), 0);
  assert.equal(customExtras({}, 2), 0);
});

test("customExtras stacks extra tiers, crown and syrup", () => {
  const spec = { tiers: 3, decoration: "pearls", syrup: "honey" };
  // 1 lb implies 1 tier → 2 extra (600) + pearls (250) + honey (150)
  assert.equal(customExtras(spec, 1), 600 + 250 + 150);
});

test("disabling a configurator option in settings removes its charge", () => {
  const spec = { tiers: 3, decoration: "pearls", syrup: "honey" };
  const settings = { custom_options: { tiers: false } };
  assert.equal(customExtras(spec, 1, settings), 250 + 150, "tier fee must be skipped");
});

test("a null decoration or syrup is priced as 'none'", () => {
  assert.equal(customExtras({ decoration: null, syrup: null }, 1), 0);
});

/* -------------------------------- labels ------------------------------- */

test("labels fall back to Bengali defaults for unknown ids", () => {
  assert.equal(crownLabel("nope"), "কোনো না");
  assert.equal(crownLabel(null), "কোনো না");
  assert.equal(syrupLabel("nope"), "কোনো না");
  assert.equal(syrupLabel(undefined), "কোনো না");
  assert.equal(crownLabel("pearls"), "মোতি বর্ডার");
  assert.equal(syrupLabel("rose"), "গোলাপ");
});

/* -------------------------------- finishes ----------------------------- */

test("the palette ships four finishes with Midnight Noir first", () => {
  assert.equal(FINISHES.length, 4);
  assert.equal(FINISHES[0].id, "dark", "the form defaults to FINISHES[0]");
});

test("finishForColor matches a finish hex case-insensitively", () => {
  assert.equal(finishForColor("#FFFFFF")?.id, "white");
  assert.equal(finishForColor("#1c1917")?.id, "dark");
});

test("finishForColor returns undefined for a hand-picked colour", () => {
  assert.equal(finishForColor("#123456"), undefined);
  assert.equal(finishForColor(null), undefined);
  assert.equal(finishForColor(""), undefined);
});

test("finishNameFor labels a known swatch and falls back for custom colours", () => {
  assert.equal(finishNameFor("#b4c49b"), "পিস্তাশিয়া সেজ");
  assert.equal(finishNameFor("#123456"), "কাস্টম");
  assert.equal(finishNameFor(undefined), "কাস্টম");
});

test("every finish defines a complete interior cross-section", () => {
  for (const finish of FINISHES) {
    assert.ok(finish.layers.sponge, `${finish.id} missing sponge layer`);
    assert.ok(finish.layers.cream, `${finish.id} missing cream layer`);
    assert.ok(finish.layers.crunch, `${finish.id} missing crunch layer`);
  }
});
