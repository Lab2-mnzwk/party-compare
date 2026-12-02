import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "..", "data");
const contentDir = path.join(process.cwd(), "content");

export type DietSource = {
  as_of: string;
  total_seats: number;
  vacancies: number;
  url: string;
};

export type Party = {
  id: string;
  name: string;
  short_name: string;
  former_name: string | null;
  category: string;
  seats: {
    shugiin: number;
    sangiin: number;
    total: number;
    basis: string;
  };
  official_urls: string[];
  notes: string;
};

export type PartiesFile = {
  as_of: string;
  description: string;
  diet_sources: {
    shugiin: DietSource;
    sangiin: DietSource;
  };
  parties: Party[];
};

export type Item = {
  id: string;
  category: string;
  name: string;
  description: string;
  source_type: string;
  priority: number;
  has_figures: boolean;
  position_tags: string[];
};

export type ItemsFile = {
  as_of: string;
  description: string;
  items: Item[];
};

export type Donor = {
  name: string;
  amount: number;
  notes?: string;
};

export type Figures = {
  year?: number;
  basis?: string;
  unit?: string;
  values?: Record<string, number>;
  grant_amount?: number | null;
  main_donors?: Record<string, Donor[]>;
  political_funding_organization?: {
    name?: string;
    values?: Record<string, number>;
    main_corporate_donors?: Donor[];
  };
};

export type Source = {
  url: string;
  title: string;
  publisher: string;
  source_type: string;
  published_at: string | null;
  excerpt?: string;
};

export type Cell = {
  party: string;
  item: string;
  summary: string;
  position_tag: string;
  sources: Source[];
  figures?: Figures | null;
  status: string;
  checked_at: string | null;
  researcher: string | null;
  verifier: string | null;
  notes?: string;
};

export type SiteConfig = {
  reportFormUrl?: string;
};

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

export function loadPartiesFile(): PartiesFile {
  return readJson<PartiesFile>(path.join(dataDir, "parties.json"));
}

export function loadItemsFile(): ItemsFile {
  return readJson<ItemsFile>(path.join(dataDir, "items.json"));
}

export function loadItemNotes(): Record<string, string> {
  return readJson<Record<string, string>>(path.join(contentDir, "item-notes.json"));
}

export function loadConfig(): SiteConfig {
  return readJson<SiteConfig>(path.join(contentDir, "config.json"));
}

export function reportFormUrl(): string {
  return (loadConfig().reportFormUrl ?? "").trim();
}

export function loadCells(itemId: string): Cell[] | null {
  if (!/^[A-Za-z0-9]+$/.test(itemId)) return null;
  const file = path.join(dataDir, "cells", `${itemId}.json`);
  if (!fs.existsSync(file)) return null;
  return readJson<Cell[]>(file);
}

export function groupItems(items: Item[]): { category: string; items: Item[] }[] {
  const groups: { category: string; items: Item[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (!last || last.category !== item.category) {
      groups.push({ category: item.category, items: [item] });
    } else {
      last.items.push(item);
    }
  }
  return groups;
}

const MAIN_CATEGORY = "国政政党";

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

export function splitParties(parties: Party[]): { main: Party[]; reference: Party[] } {
  return {
    main: parties.filter((party) => party.category === MAIN_CATEGORY),
    reference: parties.filter((party) => party.category !== MAIN_CATEGORY),
  };
}
