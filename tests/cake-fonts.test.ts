import test from "node:test";
import assert from "node:assert/strict";
import {
  CAKE_FONTS,
  CAKE_TEXT_COLORS,
  DEFAULT_CAKE_FONT,
  getCakeFont,
} from "../src/lib/cake-fonts.ts";

test("the default font is the first entry in the picker", () => {
  assert.equal(DEFAULT_CAKE_FONT, CAKE_FONTS[0].value);
});

test("every font resolves back to itself through getCakeFont", () => {
  for (const font of CAKE_FONTS) {
    assert.equal(getCakeFont(font.value).value, font.value);
  }
});

test("an unknown or empty font value falls back to the default", () => {
  assert.equal(getCakeFont("nope").value, DEFAULT_CAKE_FONT);
  assert.equal(getCakeFont("").value, DEFAULT_CAKE_FONT);
});

test("font values are unique so the form's select never collides", () => {
  const values = CAKE_FONTS.map((f) => f.value);
  assert.equal(new Set(values).size, values.length);
});

test("each font maps to a CSS variable the layout actually defines", () => {
  // layout.tsx registers one next/font variable per face; a typo here would
  // silently render the fallback family in the 3D preview.
  const declared = [
    "--font-display",
    "--font-serif-display",
    "--font-script",
    "--font-lobster",
    "--font-handwritten",
    "--font-block",
  ];
  for (const font of CAKE_FONTS) {
    const match = font.family.match(/var\((--[\w-]+)/);
    assert.ok(match, `${font.value} has no CSS variable in "${font.family}"`);
    assert.ok(
      declared.includes(match![1]),
      `${font.value} references ${match![1]}, which the layout never registers`,
    );
  }
});

test("every font ships a positive size scale", () => {
  for (const font of CAKE_FONTS) {
    assert.ok(font.scale > 0, `${font.value} scale must be positive`);
    assert.ok(font.label.length > 0, `${font.value} needs a picker label`);
  }
});

test("the text colour swatches are unique and hex shaped", () => {
  const values = CAKE_TEXT_COLORS.map((c) => c.value);
  assert.equal(new Set(values).size, values.length, "duplicate swatches confuse the picker");
  for (const value of values) {
    assert.match(value, /^#[0-9a-f]{6}$/i, `${value} is not a hex colour`);
  }
  for (const swatch of CAKE_TEXT_COLORS) {
    assert.ok(swatch.label.length > 0, "every swatch needs a label");
  }
});
