"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderControls, orderQuery, usePartyOrder } from "@/components/partyOrder";
import { ShortLabel } from "@/components/ShortLabel";
import type { Item, Party } from "@/lib/data";
import { orderParties } from "@/lib/order";

const ENTRIES = [
  { id: "theme", label: "テーマ" },
  { id: "party", label: "政党" },
  { id: "money", label: "お金" },
] as const;

type EntryId = (typeof ENTRIES)[number]["id"];

const MONEY_LINKS = [
  { id: "D01", href: (query: string) => `/money${query}#income` },
  { id: "D02b", href: (query: string) => `/money${query}#donations` },
  { id: "D04", href: (query: string) => `/items/D04${query}` },
];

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
  const items = groups.flatMap((group) => group.items);
  const money = MONEY_LINKS.flatMap((entry) => {
    const item = items.find((candidate) => candidate.id === entry.id);
    return item ? [{ item, href: entry.href(query) }] : [];
  });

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
                    <ShortLabel name={item.name} shortName={item.short_name} />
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
              <ShortLabel name={party.name} shortName={party.short_name} />
            </Link>
          ))}
        </div>
        <h3>参考欄</h3>
        <p>議席はあるが政党要件を満たさない団体と、清算手続き中の団体。</p>
        <div className="party-links">
          {sorted.reference.map((party) => (
            <Link key={party.id} href={`/parties/${party.id}${query}`}>
              <ShortLabel name={party.name} shortName={party.short_name} />
            </Link>
          ))}
        </div>
      </section>

      <section className={entry === "money" ? "entry-panel is-selected" : "entry-panel"} aria-label="お金">
        <h2>お金</h2>
        <ul>
          {money.map(({ item, href }) => (
            <li key={item.id}>
              <Link href={href}>
                <ShortLabel name={item.name} shortName={item.short_name} />
              </Link>
            </li>
          ))}
        </ul>
        <h3>
          <Link href="/compare">比較表をつくる</Link>
        </h3>
      </section>
    </div>
  );
}
