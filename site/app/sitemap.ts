import type { MetadataRoute } from "next";
import { loadItemsFile, loadPartiesFile } from "@/lib/data";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/compare",
    "/money",
    "/about",
    ...loadItemsFile().items.map((item) => `/items/${item.id}`),
    ...loadPartiesFile().parties.map((party) => `/parties/${party.id}`),
  ];

  return paths.map((path) => ({ url: new URL(path, SITE_ORIGIN).href }));
}
