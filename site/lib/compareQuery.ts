import type { OrderMode } from "@/lib/order";

export type CompareQueryGroup = {
  category: string;
  items: { id: string }[];
};

export type ComparePick = {
  partyId: string;
  itemId: string;
};

export type CompareQueryState = {
  category: string;
  itemIds: string[];
  hiddenIds: string[];
  includeReference: boolean;
  order: OrderMode;
  seed: number | null;
  pick: ComparePick | null;
};

function idsOf(groups: CompareQueryGroup[], category: string): string[] {
  return groups.find((group) => group.category === category)?.items.map((item) => item.id) ?? [];
}

function allIdsOf(groups: CompareQueryGroup[]): string[] {
  return groups.flatMap((group) => group.items.map((item) => item.id));
}

function sameIds(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

export function matchingCategory(itemIds: string[], groups: CompareQueryGroup[]): string | null {
  for (const group of groups) {
    if (sameIds(itemIds, group.items.map((item) => item.id))) return group.category;
  }
  return null;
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
    pick: null,
  };
}

export function isCompareFiltered(state: CompareQueryState, groups: CompareQueryGroup[]): boolean {
  const fallback = defaultCompareQuery(groups);
  return (
    !sameIds(state.itemIds, fallback.itemIds) ||
    state.hiddenIds.length > 0 ||
    state.includeReference !== fallback.includeReference ||
    state.order !== fallback.order
  );
}

export function parseCompareSearch(
  search: string,
  groups: CompareQueryGroup[],
  mainIds: readonly string[],
  referenceIds: readonly string[] = [],
): CompareQueryState {
  const params = new URLSearchParams(search);
  const fallback = defaultCompareQuery(groups);
  const itemCategory = new Map<string, string>();
  for (const group of groups) {
    for (const item of group.items) itemCategory.set(item.id, group.category);
  }
  const mainSet = new Set(mainIds);
  const refSet = new Set(referenceIds);

  let category = fallback.category;
  let itemIds = fallback.itemIds;
  const hasItemsParam = params.has("items");
  if (hasItemsParam) {
    const requested = (params.get("items") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => itemCategory.has(id));
    if (requested.length === 0) {
      itemIds = [];
      category = "";
    } else {
      const picked = new Set(requested);
      itemIds = allIdsOf(groups).filter((id) => picked.has(id));
      category = matchingCategory(itemIds, groups) ?? "";
    }
  }

  const hidden = new Set(
    (params.get("hide") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id !== ""),
  );
  let includeReference = params.get("ref") === "1";

  let pick: ComparePick | null = null;
  const pickRaw = params.get("pick")?.trim() ?? "";
  const colonIndex = pickRaw.indexOf(":");
  if (colonIndex > 0) {
    const partyId = pickRaw.slice(0, colonIndex).trim();
    const itemId = pickRaw.slice(colonIndex + 1).trim();
    const isKnownParty = mainSet.has(partyId) || refSet.has(partyId);
    const pickCategory = itemCategory.get(itemId);
    if (isKnownParty && pickCategory) {
      pick = { partyId, itemId };
      if (!hasItemsParam && !itemIds.includes(itemId)) {
        category = pickCategory;
        itemIds = idsOf(groups, category);
      }
      if (refSet.has(partyId)) {
        includeReference = true;
      }
    }
  }

  const focusRaw = params.get("focus")?.trim() ?? "";
  if (focusRaw && refSet.has(focusRaw)) {
    includeReference = true;
  }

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
    includeReference,
    order,
    seed,
    pick,
  };
}

export function serializeCompareSearch(state: CompareQueryState, groups: CompareQueryGroup[]): string {
  const fallback = defaultCompareQuery(groups);
  const parts: string[] = [];
  const omitItems = sameIds(state.itemIds, fallback.itemIds);
  if (!omitItems) parts.push(`items=${state.itemIds.join(",")}`);
  if (state.hiddenIds.length > 0) parts.push(`hide=${state.hiddenIds.join(",")}`);
  if (state.includeReference) parts.push("ref=1");
  if (state.order === "seats") parts.push("order=seats");
  if (state.order === "random") {
    parts.push("order=random");
    if (state.seed != null) parts.push(`seed=${state.seed}`);
  }
  if (state.pick) parts.push(`pick=${state.pick.partyId}:${state.pick.itemId}`);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export function writeCompareSearch(state: CompareQueryState, groups: CompareQueryGroup[]) {
  const url = new URL(window.location.href);
  url.search = serializeCompareSearch(state, groups);
  window.history.replaceState(null, "", url);
}
