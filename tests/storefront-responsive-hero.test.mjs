import { readFileSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const original = statSync(new URL("../public/images/limitowana-kolekcja.jpg", import.meta.url)).size;

test("storefront advertises responsive hero assets without overriding the owner's custom photo", () => {
  assert.match(page, /heroImageUrl === defaultHeroImageUrl/);
  assert.match(page, /sizes: usesDefaultHero \? defaultHeroSizes : undefined/);
  assert.match(page, /srcSet: usesDefaultHero \? defaultHeroSrcSet : undefined/);
  const carousel = readFileSync("app/storefront-hero-carousel.tsx", "utf8");
  assert.match(carousel, /src=\{cover.imageUrl\}[\s\S]{0,135}fetchPriority="high"/);
  assert.match(page, /setHeroImageUrl\(data.heroImageUrl\)/);
});

test("stock hero candidates are valid WebP containers and mobile candidates stay under budget", () => {
  for (const width of [480, 768, 1024, 1536]) {
    const asset = readFileSync(new URL(`../public/images/limitowana-kolekcja-${width}.webp`, import.meta.url));
    assert.equal(asset.toString("ascii", 0, 4), "RIFF");
    assert.equal(asset.toString("ascii", 8, 12), "WEBP");
    assert.ok(asset.length < original);
    if (width <= 768) assert.ok(asset.length < 150_000);
  }
});
