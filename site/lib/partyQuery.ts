import { formatDate } from "@/lib/labels";
import type { OrderMode } from "@/lib/order";

export type PartyOrder = OrderMode | "tag";

export type PartyQueryState = {
  order: PartyOrder;
  seed: number | null;
  hiddenIds: string[];
  includeReference: boolean;
};

export type PartyQueryOptions = {
  knownIds: readonly string[];
  allowTag: boolean;
  defaultIncludeReference: boolean;
  enableFilter: boolean;
};

export const ORDER_LABELS: { id: PartyOrder; label: string }[] = [
  { id: "yomi", label: "五十音順" },
  { id: "seats", label: "議席数順" },
  { id: "random", label: "ランダム" },
  { id: "tag", label: "区分ごと" },
];

export function orderLabel(order: PartyOrder): string {
  return ORDER_LABELS.find((option) => option.id === order)?.label ?? "五十音順";
}

export function newSeed(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] % 1000000000;
}

export function defaultPartyQuery(options: PartyQueryOptions): PartyQueryState {
  return {
    order: "yomi",
    seed: null,
    hiddenIds: [],
    includeReference: options.defaultIncludeReference,
  };
}

export function readPartyQuery(search: string, options: PartyQueryOptions): PartyQueryState {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const raw = params.get("order");
  let order: PartyOrder = "yomi";
  let seed: number | null = null;
  if (raw === "seats") order = "seats";
  else if (raw === "tag" && options.allowTag) order = "tag";
  else if (raw === "random") {
    order = "random";
    const seedRaw = params.get("seed");
    seed = seedRaw && /^\d+$/.test(seedRaw) ? Number(seedRaw) : null;
  }

  const known = new Set(options.knownIds);
  const hidden = new Set(
    options.enableFilter
      ? (params.get("hide") ?? "")
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id !== "" && known.has(id))
      : [],
  );

  let includeReference = options.defaultIncludeReference;
  if (options.enableFilter) {
    const ref = params.get("ref");
    if (ref === "1") includeReference = true;
    else if (ref === "0") includeReference = false;
  }

  return {
    order,
    seed,
    hiddenIds: options.knownIds.filter((id) => hidden.has(id)),
    includeReference,
  };
}

export function partyParamParts(state: PartyQueryState, options: PartyQueryOptions): string[] {
  const parts: string[] = [];
  if (options.enableFilter && state.hiddenIds.length > 0) parts.push(`hide=${state.hiddenIds.join(",")}`);
  if (options.enableFilter && state.includeReference !== options.defaultIncludeReference) {
    parts.push(`ref=${state.includeReference ? "1" : "0"}`);
  }
  if (state.order !== "yomi") parts.push(`order=${state.order}`);
  if (state.order === "random" && state.seed != null) parts.push(`seed=${state.seed}`);
  return parts;
}

export function applyPartyParams(params: URLSearchParams, state: PartyQueryState, options: PartyQueryOptions) {
  if (state.order === "yomi") params.delete("order");
  else params.set("order", state.order);
  if (state.order === "random" && state.seed != null) params.set("seed", String(state.seed));
  else params.delete("seed");
  if (!options.enableFilter) return;
  if (state.hiddenIds.length > 0) params.set("hide", state.hiddenIds.join(","));
  else params.delete("hide");
  if (state.includeReference === options.defaultIncludeReference) params.delete("ref");
  else params.set("ref", state.includeReference ? "1" : "0");
}

export function writePartyQuery(state: PartyQueryState, options: PartyQueryOptions) {
  const url = new URL(window.location.href);
  applyPartyParams(url.searchParams, state, options);
  url.searchParams.delete("tags");
  const search = url.searchParams.toString().replace(/%2C/g, ",");
  window.history.replaceState(null, "", `${url.pathname}${search ? `?${search}` : ""}${url.hash}`);
}

export function orderQuery(order: OrderMode, seed: number | null): string {
  if (order === "yomi") return "";
  const params = new URLSearchParams();
  params.set("order", order);
  if (order === "random" && seed != null) params.set("seed", String(seed));
  return `?${params.toString()}`;
}

export function criterion(order: PartyOrder, shugiinAsOf: string, sangiinAsOf: string): string {
  if (order === "tag") {
    return "区分ごと：区分の見出しでまとめ、区分の中は五十音順に並べます。参考欄は最後にまとめます。";
  }
  if (order === "seats") {
    return `議席数順：衆参の議席数の合計が多い順に並べます。衆院は${formatDate(shugiinAsOf)}、参院は${formatDate(sangiinAsOf)}の公表資料に基づきます。`;
  }
  if (order === "random") {
    return "ランダム：党の並びをランダムに表示します。このURLを開くと、同じ順で表示されます。";
  }
  return "五十音順：略称の読みの五十音順に並べます。";
}
