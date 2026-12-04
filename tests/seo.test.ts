import test from "node:test";
import assert from "node:assert/strict";
import {
  organizationLd,
  productLd,
  blogLd,
  breadcrumbLd,
  websiteLd,
  ldJson,
} from "../src/lib/seo.ts";
import type { Cake, Review, Settings } from "../src/lib/types.ts";

const settings: Settings = {
  store_name: "Super Cake",
  tagline: "Fresh cakes, made to order",
  phone: "01712345678",
  whatsapp_phone: "01712345678",
  email: "hello@supercake.example",
  address: "Dhaka",
  instagram: "https://instagram.com/supercake",
  facebook: "https://facebook.com/supercake",
} as Settings;

const cake: Cake = {
  id: "cake-1",
  name: "Chocolate Truffle",
  slug: "chocolate-truffle",
  description: "Rich chocolate sponge with truffle ganache",
  base_price: 1200,
  stock: 5,
  category: "Chocolate",
  image_urls: ["/cakes/choco.jpg", "https://cdn.example.com/choco.jpg"],
  occasions: ["birthday"],
  is_custom_available: false,
  is_featured: false,
  is_active: true,
} as Cake;

/* ---------------------------- organizationLd ---------------------------- */

test("organizationLd describes the shop as a Bakery", () => {
  const ld = organizationLd(settings);
  assert.equal(ld["@type"], "Bakery");
  assert.equal(ld.name, settings.store_name);
  assert.equal(ld.telephone, settings.phone);
  assert.equal(ld.address.addressCountry, "BD");
});

test("organizationLd only lists social profiles that are actually set", () => {
  const ld = organizationLd({ ...settings, facebook: "", instagram: "" } as Settings);
  assert.deepEqual(ld.sameAs, [], "empty social links must not be advertised");
});

/* ------------------------------ productLd ------------------------------ */

test("productLd marks an in-stock cake as available", () => {
  const ld = productLd(cake, [], settings);
  assert.equal(ld["@type"], "Product");
  assert.equal(ld.offers.availability, "https://schema.org/InStock");
  assert.equal(ld.offers.priceCurrency, "BDT");
  assert.equal(ld.offers.price, 1200);
});

test("productLd marks a sold-out cake as out of stock", () => {
  const ld = productLd({ ...cake, stock: 0 }, [], settings);
  assert.equal(ld.offers.availability, "https://schema.org/OutOfStock");
});

test("productLd absolutises relative image paths but leaves absolute ones alone", () => {
  const ld = productLd(cake, [], settings);
  assert.ok(ld.image[0].startsWith("http"), "relative path must gain the site origin");
  assert.equal(ld.image[1], "https://cdn.example.com/choco.jpg");
});

test("productLd omits aggregateRating when no review is approved", () => {
  const ld = productLd(cake, [], settings);
  assert.ok(!("aggregateRating" in ld && ld.aggregateRating), "rating without reviews is schema spam");
});

test("unapproved reviews are excluded from the aggregate rating", () => {
  const reviews = [
    { rating: 5, is_approved: true },
    { rating: 1, is_approved: true },
    { rating: 1, is_approved: false },
  ] as Review[];
  const ld = productLd(cake, reviews, settings);
  // (5 + 1) / 2 = 3, rounded to one decimal
  assert.equal(ld.aggregateRating?.ratingValue, 3);
  assert.equal(ld.aggregateRating?.reviewCount, 2, "pending review must not count");
});

test("a fractional average rating is rounded to one decimal place", () => {
  const reviews = [
    { rating: 5, is_approved: true },
    { rating: 4, is_approved: true },
    { rating: 5, is_approved: true },
  ] as Review[];
  const ld = productLd(cake, reviews, settings);
  assert.equal(ld.aggregateRating?.ratingValue, 4.7);
});

/* ------------------------------ blogLd --------------------------------- */

test("blogLd points mainEntityOfPage at the post's canonical URL", () => {
  const ld = blogLd(
    {
      title: "How we bake",
      slug: "how-we-bake",
      excerpt: "A look behind the oven",
      cover_image: "/blog/oven.jpg",
      published_at: "2026-01-01",
    },
    settings,
  );
  assert.equal(ld["@type"], "BlogPosting");
  assert.ok(ld.mainEntityOfPage.endsWith("/blog/how-we-bake"));
  assert.ok(ld.image?.[0].startsWith("http"), "cover path must be absolute for Google");
  assert.equal(ld.datePublished, "2026-01-01");
});

test("blogLd without a cover image simply omits the image key", () => {
  const ld = blogLd({ title: "T", slug: "t", excerpt: "e" }, settings);
  assert.equal(ld.image, undefined);
});

/* ---------------------------- breadcrumbLd ----------------------------- */

test("breadcrumb positions items in the order given", () => {
  const ld = breadcrumbLd([
    { name: "Home", item: "/" },
    { name: "Cakes", item: "/cakes" },
    { name: "Chocolate Truffle" },
  ]);
  assert.equal(ld.itemListElement.length, 3);
  assert.equal(ld.itemListElement[0].position, 1);
  assert.equal(ld.itemListElement[2].position, 3);
  assert.equal(ld.itemListElement[2].name, "Chocolate Truffle");
  assert.ok(!("item" in ld.itemListElement[2]), "the current page has no link");
});

/* ------------------------------ websiteLd ------------------------------ */

test("websiteLd offers a search action scoped to the cakes route", () => {
  const ld = websiteLd(settings);
  assert.equal(ld["@type"], "WebSite");
  assert.ok(ld.potentialAction.target.urlTemplate.endsWith("/cakes?q={search_term_string}"));
});

/* ------------------------------- ldJson -------------------------------- */

test("ldJson escapes '<' so injected tags cannot break out of the script", () => {
  const out = ldJson({ note: "</script><script>alert(1)</script>" });
  assert.ok(!out.includes("</script>"), "raw closing tag would end the JSON-LD element");
  assert.ok(out.includes("\\u003c"));
});

test("ldJson round-trips through JSON.parse", () => {
  const data = { name: "Super Cake", price: 1200 };
  assert.deepEqual(JSON.parse(ldJson(data)), data);
});
