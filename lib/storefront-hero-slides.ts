export type HeroSlide = { id: string; name: string; imageUrl: string };

export function heroPhotoSlides(products: readonly { id: string; name: string; imageUrl?: string | null; isVisible?: boolean }[]): HeroSlide[] {
  const seen = new Set<string>();
  const slides: HeroSlide[] = [];
  for (const product of products) {
    if (product.isVisible === false || !product.imageUrl?.trim() || seen.has(product.id)) continue;
    slides.push({ id: product.id, name: product.name, imageUrl: product.imageUrl });
    seen.add(product.id);
  }
  return slides;
}

export function nextHeroSlide(slides: readonly HeroSlide[], currentId: string | null, direction: 1 | -1) {
  if (!slides.length) return undefined;
  const index = slides.findIndex(slide => slide.id === currentId);
  return slides[index < 0
    ? direction === 1 ? 0 : slides.length - 1
    : (index + direction + slides.length) % slides.length];
}
