import type { OrderMode } from "@/lib/order";
import { partyParamParts, readPartyQuery } from "@/lib/partyQuery";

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
  return state.hiddenIds.length > 0 || matchingCategory(state.itemIds, groups) == null;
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

  const partyQuery = readPartyQuery(search, {
    knownIds: mainIds,
    allowTag: false,
    defaultIncludeReference: false,
    enableFilter: true,
  });
  let includeReference = partyQuery.includeReference;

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

  const order: OrderMode = partyQuery.order === "seats" || partyQuery.order === "random" ? partyQuery.order : "yomi";

  return {
    category,
    itemIds,
    hiddenIds: partyQuery.hiddenIds,
    includeReference,
    order,
    seed: order === "random" ? partyQuery.seed : null,
    pick,
  };
}

export function serializeCompareSearch(state: CompareQueryState, groups: CompareQueryGroup[]): string {
  const fallback = defaultCompareQuery(groups);
  const parts: string[] = [];
  const omitItems = sameIds(state.itemIds, fallback.itemIds);
  if (!omitItems) parts.push(`items=${state.itemIds.join(",")}`);
  parts.push(
    ...partyParamParts(
      {
        order: state.order,
        seed: state.seed,
        hiddenIds: state.hiddenIds,
        includeReference: state.includeReference,
      },
      {
        knownIds: [],
        allowTag: false,
        defaultIncludeReference: false,
        enableFilter: true,
      },
    ),
  );
  if (state.pick) parts.push(`pick=${state.pick.partyId}:${state.pick.itemId}`);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export function writeCompareSearch(state: CompareQueryState, groups: CompareQueryGroup[]) {
  const url = new URL(window.location.href);
  url.search = serializeCompareSearch(state, groups);
  window.history.replaceState(null, "", url);
}
