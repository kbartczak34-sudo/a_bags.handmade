import type { CatalogProduct } from "./catalog";

export function normalizeCatalogSearch(value: string) {
  return value.toLocaleLowerCase("pl").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").trim();
}

const colorNames: [string, RegExp][] = [
  ["Beż", /\bbez(?:ow\w*|u)?\b/],
  ["Biel", /\bbial\w*\b|\bwhite\b/],
  ["Bordo", /\bbord\w*\b|\bburgundy\b/],
  ["Brąz", /\bbraz\w*\b|\bmokk\w*\b|\bmocha\b|\bczekolad\w*\b/],
  ["Czerń", /\bczarn\w*\b|\bblack\b/],
  ["Czerwień", /\bczerw\w*\b|\bscarlet\b/],
  ["Fiolet", /\bfiolet\w*\b|\blawend\w*\b|\bviolet\b|\blila\b/],
  ["Granat", /\bgranat\w*\b|\bnavy\b/],
  ["Krem", /\bkrem\w*\b|\bcream\b/],
  ["Niebieski", /\bniebiesk\w*\b|\bblekit\w*\b|\bblue\b/],
  ["Róż", /\broz(?:u|owy|owa|owe|owym|owych|owego|owymi)?\b|\bfuksj\w*\b|\bpink\b|\bblush\b/],
  ["Turkus", /\bturkus\w*\b|\bturquoise\b/],
  ["Zieleń", /\bziel\w*\b|\bszmaragd\w*\b|\boliwk\w*\b|\bemerald\b|\bgreen\b/],
  ["Żółty", /\bzolt\w*\b|\bmusztard\w*\b|\byellow\b/],
];

/** Owner-entered attributes take priority; descriptions supply concise fallbacks. */
export function getCatalogColor(
  product: Pick<CatalogProduct, "name" | "detail">,
  ownerColor?: string,
): string {
  if (ownerColor?.trim()) return ownerColor.trim();
  const text = normalizeCatalogSearch(`${product.detail} ${product.name}`);
  const colors = colorNames.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
  if (colors.length) return colors.join(" / ");
  if (/\bwielokolor\w*\b|\bmulticolou?r\w*\b|\bmix kolorow\b/.test(text)) return "Wielokolorowa";
  return "";
}
