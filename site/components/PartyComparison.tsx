"use client";

import { useEffect } from "react";
import { OrderControls, usePartyOrder } from "@/components/partyOrder";
import { PartyBlock } from "@/components/PartyBlock";
import { ShortLabel } from "@/components/ShortLabel";
import type { Cell, ModelLabelRule, Party } from "@/lib/data";
import { orderParties } from "@/lib/order";

type Props = {
  parties: Party[];
  readings: Record<string, string>;
  cells: Cell[];
  positionTags: string[];
  modelLabels: ModelLabelRule[];
  shugiinAsOf: string;
  sangiinAsOf: string;
};

function openParty(id: string) {
  const element = document.getElementById(`party-${id}`) as HTMLDetailsElement | null;
  if (element) element.open = true;
}

function setAllParties(open: boolean) {
  document.querySelectorAll<HTMLDetailsElement>("details.party-detail").forEach((element) => {
    element.open = open;
  });
}

export function PartyComparison({
  parties,
  readings,
  cells,
  positionTags,
  modelLabels,
  shugiinAsOf,
  sangiinAsOf,
}: Props) {
  const { order, seed, choose } = usePartyOrder();
  const byParty = new Map(cells.map((cell) => [cell.party, cell]));

  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (id.startsWith("party-")) openParty(id.slice("party-".length));
    };
    openFromHash();
  }, []);

  const sorted = orderParties(parties, readings, order === "random" && seed == null ? "yomi" : order, seed ?? 0);
  const ordered = [...sorted.main, ...sorted.reference];

  return (
    <>
      <OrderControls order={order} onChoose={choose} shugiinAsOf={shugiinAsOf} sangiinAsOf={sangiinAsOf} />

      <section>
        <h2>区分ごとの党</h2>
        <ul className="tag-index">
          {positionTags.map((tag) => {
            const matches = ordered.filter((party) => byParty.get(party.id)?.position_tag === tag);
            return (
              <li key={tag}>
                <span className={tag === "明記なし" ? "tag-unstated keep-term" : "keep-term"}>{tag}</span>：
                {matches.length === 0
                  ? "該当なし"
                  : matches.map((party, index) => (
                      <span key={party.id}>
                        {index > 0 ? "、" : null}
                        <a
                          href={`#party-${party.id}`}
                          onClick={() => openParty(party.id)}
                        >
                          <ShortLabel name={party.name} shortName={party.short_name} />
                        </a>
                      </span>
                    ))}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="open-all">
        <button type="button" onClick={() => setAllParties(true)}>
          すべて開く
        </button>
        <button type="button" onClick={() => setAllParties(false)}>
          すべて閉じる
        </button>
      </p>

      <section>
        <h2>本表</h2>
        {sorted.main.map((party) => (
          <PartyBlock
            key={party.id}
            party={party}
            cell={byParty.get(party.id)}
            showCategory={false}
            modelLabels={modelLabels}
          />
        ))}
      </section>

      <section>
        <h2>参考欄</h2>
        <p>議席はあるが政党要件を満たさない団体と、清算手続き中の団体。</p>
        {sorted.reference.map((party) => (
          <PartyBlock
            key={party.id}
            party={party}
            cell={byParty.get(party.id)}
            showCategory
            modelLabels={modelLabels}
          />
        ))}
      </section>
    </>
  );
}
