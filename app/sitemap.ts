import type { MetadataRoute } from "next";

import { listStorefrontProducts } from "../lib/products";
import { productPath, storefrontOrigin as base } from "../lib/product-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = [
    "/",
    "/regulamin",
    "/polityka-prywatnosci",
    "/cookies",
    "/zwroty-i-reklamacje",
    "/zwroty-i-reklamacje/zgloszenie",
    "/bezpieczenstwo-produktow",
  ];

  const products = await listStorefrontProducts();
  const pages: MetadataRoute.Sitemap = routes.map((route, index) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : index === 1 ? 0.6 : route.includes("zgloszenie") ? 0.4 : 0.5,
  }));
  return [...pages, ...products.map(product => ({ url: base + productPath(product.id), priority: 0.8 }))];
}
