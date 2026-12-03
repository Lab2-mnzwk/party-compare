"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderControls, orderQuery, usePartyOrder } from "@/components/partyOrder";
import type { Item, Party } from "@/lib/data";
import { orderParties } from "@/lib/order";

const ENTRIES = [
  { id: "theme", label: "テーマ" },
  { id: "party", label: "政党" },
  { id: "money", label: "お金" },
] as const;

type EntryId = (typeof ENTRIES)[number]["id"];

const MONEY_IDS = ["D01", "D02b", "D04"];

export function HomeEntries({
  groups,
  parties,
  readings,
  shugiinAsOf,
  sangiinAsOf,
}: {
  groups: { category: string; items: Item[] }[];
  parties: Party[];
  readings: Record<string, string>;
  shugiinAsOf: string;
  sangiinAsOf: string;
}) {
  const [entry, setEntry] = useState<EntryId>("theme");
  const { order, seed, choose } = usePartyOrder();
  const query = orderQuery(order, seed);
  const sorted = orderParties(parties, readings, order === "random" && seed == null ? "yomi" : order, seed ?? 0);
  const money = MONEY_IDS.map((id) => groups.flatMap((group) => group.items).find((item) => item.id === id)).filter(
    (item): item is Item => item != null,
  );

  return (
    <div className="home-entries">
      <div className="entry-tabs" role="tablist" aria-label="入口">
        {ENTRIES.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={entry === option.id}
            onClick={() => setEntry(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <section className={entry === "theme" ? "entry-panel is-selected" : "entry-panel"} aria-label="テーマ">
        <h2>テーマ</h2>
        {groups.map((group) => (
          <section key={group.category}>
            <h3>{group.category}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link href={`/items/${item.id}${query}`}>
                    <abbr title={item.name}>{item.short_name}</abbr>
                  </Link>
                  {item.id === "D03" ? "（準備中）" : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section className={entry === "party" ? "entry-panel is-selected" : "entry-panel"} aria-label="政党">
        <h2>政党</h2>
        <OrderControls order={order} onChoose={choose} shugiinAsOf={shugiinAsOf} sangiinAsOf={sangiinAsOf} />
        <div className="party-links">
          {sorted.main.map((party) => (
            <Link key={party.id} href={`/parties/${party.id}${query}`}>
              <abbr title={party.name}>{party.short_name}</abbr>
            </Link>
          ))}
        </div>
        <h3>参考欄</h3>
        <p>議席はあるが政党要件を満たさない団体と、清算手続き中の団体。</p>
        <div className="party-links">
          {sorted.reference.map((party) => (
            <Link key={party.id} href={`/parties/${party.id}${query}`}>
              <abbr title={party.name}>{party.short_name}</abbr>
            </Link>
          ))}
        </div>
      </section>

      <section className={entry === "money" ? "entry-panel is-selected" : "entry-panel"} aria-label="お金">
        <h2>お金</h2>
        <ul>
          {money.map((item) => (
            <li key={item.id}>
              <Link href={`/items/${item.id}${query}`}>
                <abbr title={item.name}>{item.short_name}</abbr>
              </Link>
            </li>
          ))}
        </ul>
        <p>グラフのページは準備中。</p>
      </section>
    </div>
  );
}
