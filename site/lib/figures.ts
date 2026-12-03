import type { Figures } from "@/lib/data";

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
