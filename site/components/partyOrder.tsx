"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/labels";
import { type OrderMode } from "@/lib/order";

export const ORDER_OPTIONS: { id: OrderMode; label: string }[] = [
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

export function orderQuery(order: OrderMode, seed: number | null): string {
  if (order === "yomi") return "";
  const params = new URLSearchParams();
  params.set("order", order);
  if (order === "random" && seed != null) params.set("seed", String(seed));
  return `?${params.toString()}`;
}

export function criterion(order: OrderMode, shugiinAsOf: string, sangiinAsOf: string): string {
  if (order === "seats") {
    return `議席数順：衆参の議席数の合計が多い順に並べます。衆院は${formatDate(shugiinAsOf)}、参院は${formatDate(sangiinAsOf)}の公表資料に基づきます。`;
  }
  if (order === "random") {
    return "ランダム：党の並びをランダムに表示します。このURLを開くと、同じ順で表示されます。";
  }
  return "五十音順：略称の読みの五十音順に並べます。";
}

export function usePartyOrder() {
  const [order, setOrder] = useState<OrderMode>("yomi");
  const [seed, setSeed] = useState<number | null>(null);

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

  return { order, seed, choose };
}

export function OrderControls({
  order,
  onChoose,
  shugiinAsOf,
  sangiinAsOf,
}: {
  order: OrderMode;
  onChoose: (order: OrderMode) => void;
  shugiinAsOf: string;
  sangiinAsOf: string;
}) {
  return (
    <>
      <fieldset className="order-switch">
        <legend>並び順</legend>
        <div className="order-buttons">
          {ORDER_OPTIONS.map((option) => (
            <button key={option.id} type="button" aria-pressed={order === option.id} onClick={() => onChoose(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <p>{criterion(order, shugiinAsOf, sangiinAsOf)}</p>
    </>
  );
}
