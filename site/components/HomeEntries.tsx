"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OrderControls, orderQuery, usePartyOrder } from "@/components/partyOrder";
import { ShortLabel } from "@/components/ShortLabel";
import type { Item, Party } from "@/lib/data";
import { orderParties } from "@/lib/order";

const ENTRIES = [
  { id: "theme", param: "themes", label: "テーマ" },
  { id: "party", param: "parties", label: "政党" },
  { id: "money", param: "money", label: "お金" },
] as const;

type EntryId = (typeof ENTRIES)[number]["id"];

function parseEntryParam(search: string): EntryId {
  const raw = new URLSearchParams(search).get("entry")?.trim().toLowerCase();
  if (raw === "parties" || raw === "party") return "party";
  if (raw === "money") return "money";
  return "theme";
}

function writeEntryParam(next: EntryId) {
  const url = new URL(window.location.href);
  if (next === "theme") url.searchParams.delete("entry");
  else {
    const param = ENTRIES.find((entry) => entry.id === next)?.param ?? next;
    url.searchParams.set("entry", param);
  }
  window.history.replaceState(null, "", url);
}

const MONEY_LINKS = [
  { id: "D01", label: "収入の内訳（グラフ）", href: (query: string) => `/money${query}#income` },
  { id: "D02b", label: "企業・団体献金の主張と記録", href: (query: string) => `/money${query}#donations` },
  { id: "D04", label: null, href: (query: string) => `/items/D04${query}` },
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
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { order, seed, choose } = usePartyOrder();
  const query = orderQuery(order, seed);
  const sorted = orderParties(parties, readings, order === "random" && seed == null ? "yomi" : order, seed ?? 0);
  const items = groups.flatMap((group) => group.items);
  const money = MONEY_LINKS.flatMap((link) => {
    const item = items.find((candidate) => candidate.id === link.id);
    return item ? [{ item, label: link.label, href: link.href(query) }] : [];
  });

  useEffect(() => {
    const sync = () => setEntry(parseEntryParam(window.location.search));
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  function selectEntry(next: EntryId) {
    setEntry(next);
    writeEntryParam(next);
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % ENTRIES.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + ENTRIES.length) % ENTRIES.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = ENTRIES.length - 1;
    if (nextIndex == null) return;
    event.preventDefault();
    const target = ENTRIES[nextIndex];
    selectEntry(target.id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="home-entries">
      <div className="entry-tabs" role="tablist" aria-label="入口">
        {ENTRIES.map((option, index) => (
          <button
            key={option.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`entry-tab-${option.id}`}
            type="button"
            role="tab"
            tabIndex={entry === option.id ? 0 : -1}
            aria-selected={entry === option.id}
            aria-controls={`entry-panel-${option.id}`}
            onClick={() => selectEntry(option.id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className="home-compare-link">
        <Link href="/compare">比較表をつくる</Link>
      </p>

      <section
        id="entry-panel-theme"
        className={entry === "theme" ? "entry-panel is-selected" : "entry-panel"}
        role="tabpanel"
        aria-labelledby="entry-tab-theme"
      >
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

      <section
        id="entry-panel-party"
        className={entry === "party" ? "entry-panel is-selected" : "entry-panel"}
        role="tabpanel"
        aria-labelledby="entry-tab-party"
      >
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
        <p>議席はあるものの政党要件を満たさない団体と、清算手続き中の団体を載せています。</p>
        <div className="party-links">
          {sorted.reference.map((party) => (
            <Link key={party.id} href={`/parties/${party.id}${query}`}>
              <ShortLabel name={party.name} shortName={party.short_name} />
            </Link>
          ))}
        </div>
      </section>

      <section
        id="entry-panel-money"
        className={entry === "money" ? "entry-panel is-selected" : "entry-panel"}
        role="tabpanel"
        aria-labelledby="entry-tab-money"
      >
        <h2>お金</h2>
        <ul>
          {money.map(({ item, label, href }) => (
            <li key={item.id}>
              <Link href={href}>
                {label ?? <ShortLabel name={item.name} shortName={item.short_name} />}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
