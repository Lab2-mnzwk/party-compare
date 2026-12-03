import type { Figures, Source } from "@/lib/data";

export type OriginalPage = { page: number; href: string };

export function originalPages(
  figures: Figures | null | undefined,
  sources: Source[],
  key: string,
): OriginalPage[] {
  const ref = figures?.page_refs?.[key];
  if (!ref) return [];
  const url = sources[ref.source]?.url;
  if (!url || !/^https?:\/\//i.test(url)) return [];
  const base = url.split("#", 1)[0];
  return [ref.page, ...(ref.pages ?? [])]
    .filter((page) => Number.isInteger(page) && page > 0)
    .map((page) => ({ page, href: `${base}#page=${page}` }));
}

export function organizationValueKey(label: string): string {
  return `political_funding_organization.values.${label}`;
}

export function hasDisplayableFigures(figures: Figures | null | undefined): boolean {
  if (!figures) return false;
  if (figures.values && Object.keys(figures.values).length > 0) return true;
  if (typeof figures.grant_amount === "number") return true;
  if (figures.main_donors) {
    for (const donors of Object.values(figures.main_donors)) {
      if (donors.length > 0) return true;
    }
  }
  const org = figures.political_funding_organization;
  if (org?.values && Object.keys(org.values).length > 0) return true;
  if (org?.main_corporate_donors && org.main_corporate_donors.length > 0) return true;
  return false;
}
