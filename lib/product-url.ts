export const storefrontOrigin = "https://abagshandmade.pl";

export function productPath(id: string) {
  return `/torebki/${encodeURIComponent(id)}`;
}
