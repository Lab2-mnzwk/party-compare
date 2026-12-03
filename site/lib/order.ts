import type { Party } from "@/lib/data";

export type OrderMode = "yomi" | "seats" | "random";

const MAIN_CATEGORY = "国政政党";
const yomiCollator = new Intl.Collator("ja");

export function readingOf(party: Party, readings: Record<string, string>): string {
  return readings[party.id] ?? party.short_name;
}

export function compareYomi(a: Party, b: Party, readings: Record<string, string>): number {
  return yomiCollator.compare(readingOf(a, readings), readingOf(b, readings));
}

export function compareSeats(a: Party, b: Party, readings: Record<string, string>): number {
  if (b.seats.total !== a.seats.total) return b.seats.total - a.seats.total;
  if (b.seats.shugiin !== a.seats.shugiin) return b.seats.shugiin - a.seats.shugiin;
  return compareYomi(a, b, readings);
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleParties(parties: Party[], seed: number): Party[] {
  const copy = [...parties];
  const random = mulberry32(seed);
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap];
    copy[swap] = current;
  }
  return copy;
}

export function orderParties(
  parties: Party[],
  readings: Record<string, string>,
  mode: OrderMode,
  seed: number,
): { main: Party[]; reference: Party[] } {
  const main = parties.filter((party) => party.category === MAIN_CATEGORY);
  const reference = parties.filter((party) => party.category !== MAIN_CATEGORY);
  const sortGroup = (group: Party[], groupSeed: number) => {
    if (mode === "seats") return [...group].sort((a, b) => compareSeats(a, b, readings));
    if (mode === "random") return shuffleParties(group, groupSeed);
    return [...group].sort((a, b) => compareYomi(a, b, readings));
  };
  return {
    main: sortGroup(main, seed),
    reference: sortGroup(reference, seed + 1),
  };
}
