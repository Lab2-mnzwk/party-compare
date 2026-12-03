import type { OrderMode } from "@/lib/order";

export type CompareQueryGroup = {
  category: string;
  items: { id: string }[];
};

export type CompareQueryState = {
  category: string;
  itemIds: string[];
  hiddenIds: string[];
  includeReference: boolean;
  order: OrderMode;
  seed: number | null;
};

function idsOf(groups: CompareQueryGroup[], category: string): string[] {
  return groups.find((group) => group.category === category)?.items.map((item) => item.id) ?? [];
}

function sameIds(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

export function defaultCompareQuery(groups: CompareQueryGroup[]): CompareQueryState {
  const category = groups[0]?.category ?? "";
  return {
    category,
    itemIds: idsOf(groups, category),
    hiddenIds: [],
    includeReference: false,
    order: "yomi",
    seed: null,
  };
}

export function parseCompareSearch(
  search: string,
  groups: CompareQueryGroup[],
  mainIds: readonly string[],
): CompareQueryState {
  const params = new URLSearchParams(search);
  const fallback = defaultCompareQuery(groups);
  const itemCategory = new Map<string, string>();
  for (const group of groups) {
    for (const item of group.items) itemCategory.set(item.id, group.category);
  }

  let category = fallback.category;
  let itemIds = fallback.itemIds;
  if (params.has("items")) {
    const requested = (params.get("items") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => itemCategory.has(id));
    if (requested.length === 0) {
      itemIds = [];
    } else {
      category = itemCategory.get(requested[0]) ?? fallback.category;
      const picked = new Set(requested);
      itemIds = idsOf(groups, category).filter((id) => picked.has(id));
    }
  }

  const hidden = new Set(
    (params.get("hide") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id !== ""),
  );
  const orderRaw = params.get("order");
  let order: OrderMode = "yomi";
  let seed: number | null = null;
  if (orderRaw === "seats") order = "seats";
  if (orderRaw === "random") {
    order = "random";
    const seedRaw = params.get("seed");
    seed = seedRaw && /^\d+$/.test(seedRaw) ? Number(seedRaw) : null;
  }

  return {
    category,
    itemIds,
    hiddenIds: mainIds.filter((id) => hidden.has(id)),
    includeReference: params.get("ref") === "1",
    order,
    seed,
  };
}

export function serializeCompareSearch(state: CompareQueryState, groups: CompareQueryGroup[]): string {
  const fallback = defaultCompareQuery(groups);
  const parts: string[] = [];
  const omitItems = state.category === fallback.category && sameIds(state.itemIds, fallback.itemIds);
  if (!omitItems) parts.push(`items=${state.itemIds.join(",")}`);
  if (state.hiddenIds.length > 0) parts.push(`hide=${state.hiddenIds.join(",")}`);
  if (state.includeReference) parts.push("ref=1");
  if (state.order === "seats") parts.push("order=seats");
  if (state.order === "random") {
    parts.push("order=random");
    if (state.seed != null) parts.push(`seed=${state.seed}`);
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export function writeCompareSearch(state: CompareQueryState, groups: CompareQueryGroup[]) {
  const url = new URL(window.location.href);
  url.search = serializeCompareSearch(state, groups);
  window.history.replaceState(null, "", url);
}
