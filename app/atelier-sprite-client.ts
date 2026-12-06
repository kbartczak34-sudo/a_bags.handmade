import { EXACT_ATELIER_SPRITE_PARTS } from "../lib/exact-customizer-library";

let pending: Promise<Blob> | undefined;

// Reference photos and the fallback renderer use the same immutable sprite.
// Share its download and decoding; each renderer owns its own object URL.
export function loadAtelierSpriteBlob(): Promise<Blob> {
  if (pending) return pending;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  const request = Promise.all(EXACT_ATELIER_SPRITE_PARTS.map(async (path) => {
    const response = await fetch(path, { cache: "force-cache", signal: controller.signal });
    if (!response.ok) throw new Error(`Nie udało się wczytać biblioteki atelier: ${path}`);
    return (await response.text()).trim();
  })).then((parts) => {
    const binary = atob(parts.join(""));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new Blob([bytes], { type: "image/webp" });
  }).catch((error: unknown) => {
    controller.abort();
    if (pending === request) pending = undefined;
    throw error;
  }).finally(() => clearTimeout(timer));
  pending = request;
  return request;
}
