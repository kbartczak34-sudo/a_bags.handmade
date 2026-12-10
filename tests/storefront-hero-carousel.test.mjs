import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
const read = file => readFileSync(file, "utf8");
const { outputText } = ts.transpileModule(read("lib/storefront-hero-slides.ts"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { heroPhotoSlides, nextHeroSlide } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("carousel takes all photographed visible catalog records, in order without duplicate ids", () => {
  const products = Array.from({length:13}, (_, i) => ({id:"photo-"+i,name:"Model "+i,imageUrl:"/api/product-image?id=photo-"+i}));
  const slides = heroPhotoSlides([...products, {...products[0]}, {id:"hidden",name:"Ukryty",imageUrl:"/hidden",isVisible:false}, {id:"blank",name:"Bez zdjęcia",imageUrl:""}]);
  assert.deepEqual(slides, products);
  let current = null;
  for (const slide of slides) {
    const next = nextHeroSlide(slides, current, 1);
    assert.equal(next.id, slide.id);
    current = next.id;
  }
  assert.equal(nextHeroSlide(slides, current, 1).id, slides[0].id);
  assert.equal(nextHeroSlide(slides, slides[0].id, -1).id, current);
  assert.equal(nextHeroSlide([], null, 1), undefined);
});

test("carousel keeps responsive first image and only loads the chosen replacement", () => {
  const source = read("app/storefront-hero-carousel.tsx");
  assert.match(source, /srcSet=\{cover.srcSet\}.*fetchPriority="high"/);
  assert.match(source, /if \(!target\) return;\s*const request = target;\s*const image = new Image/);
  assert.doesNotMatch(source, /slides\.map\(.*<img/);
  assert.match(source, /prefers-reduced-motion/);
  assert.match(source, /visibilitychange/);
  assert.match(source, /IntersectionObserver/);
  assert.match(source, /Wstrzymaj automatyczne przewijanie/);
  assert.match(source, /onTouchEnd/);
  assert.match(source, /ArrowLeft/);
});
