"use client";

import { useEffect, useState } from "react";
import { PartyBlock } from "@/components/PartyBlock";
import type { Cell, Party } from "@/lib/data";
import { formatDate } from "@/lib/labels";
import { orderParties, type OrderMode } from "@/lib/order";

type Props = {
  parties: Party[];
  readings: Record<string, string>;
  cells: Cell[];
  shugiinAsOf: string;
  sangiinAsOf: string;
};

const ORDER_OPTIONS: { id: OrderMode; label: string }[] = [
  { id: "yomi", label: "五十音順" },
  { id: "seats", label: "議席数順" },
  { id: "random", label: "ランダム" },
];

function newSeed(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] % 1000000000;
}

function readOrder(): { order: OrderMode; seed: number | null } {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("order");
  if (raw === "seats") return { order: "seats", seed: null };
  if (raw === "random") {
    const seedRaw = params.get("seed");
    const seed = seedRaw && /^\d+$/.test(seedRaw) ? Number(seedRaw) : null;
    return { order: "random", seed };
  }
  return { order: "yomi", seed: null };
}

function writeOrder(order: OrderMode, seed: number | null) {
  const url = new URL(window.location.href);
  url.searchParams.set("order", order);
  if (order === "random" && seed != null) url.searchParams.set("seed", String(seed));
  else url.searchParams.delete("seed");
  window.history.replaceState(null, "", url);
}

function criterion(order: OrderMode, shugiinAsOf: string, sangiinAsOf: string): string {
  if (order === "seats") {
    return `議席数順：衆参の議席数の合計の多い順。衆院は${formatDate(shugiinAsOf)}、参院は${formatDate(sangiinAsOf)}の公表資料による。`;
  }
  if (order === "random") {
    return "ランダム：選んだときに決めた順。同じリンクでは同じ順になる。";
  }
  return "五十音順：党名の読みの五十音順。";
}

export function PartyComparison({ parties, readings, cells, shugiinAsOf, sangiinAsOf }: Props) {
  const [order, setOrder] = useState<OrderMode>("yomi");
  const [seed, setSeed] = useState<number | null>(null);
  const byParty = new Map(cells.map((cell) => [cell.party, cell]));

  useEffect(() => {
    const apply = () => {
      const current = readOrder();
      if (current.order === "random" && current.seed == null) {
        const nextSeed = newSeed();
        setOrder("random");
        setSeed(nextSeed);
        writeOrder("random", nextSeed);
        return;
      }
      setOrder(current.order);
      setSeed(current.seed);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, []);

  function choose(next: OrderMode) {
    if (next === "random") {
      const nextSeed = newSeed();
      setOrder("random");
      setSeed(nextSeed);
      writeOrder("random", nextSeed);
      return;
    }
    setOrder(next);
    setSeed(null);
    writeOrder(next, null);
  }

  const sorted = orderParties(parties, readings, order === "random" && seed == null ? "yomi" : order, seed ?? 0);

  return (
    <>
      <fieldset className="order-switch">
        <legend>並び順</legend>
        <div className="order-buttons">
          {ORDER_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={order === option.id}
              onClick={() => choose(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <p>{criterion(order, shugiinAsOf, sangiinAsOf)}</p>

      <section>
        <h2>本表</h2>
        {sorted.main.map((party) => (
          <PartyBlock key={party.id} party={party} cell={byParty.get(party.id)} showCategory={false} />
        ))}
      </section>

      <section>
        <h2>参考欄</h2>
        <p>議席はあるが政党要件を満たさない団体と、清算手続き中の団体。</p>
        {sorted.reference.map((party) => (
          <PartyBlock key={party.id} party={party} cell={byParty.get(party.id)} showCategory />
        ))}
      </section>
    </>
  );
}
