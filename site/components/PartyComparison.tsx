"use client";

import { useEffect, useState } from "react";
import { OrderControls, usePartyOrder } from "@/components/partyOrder";
import { ShortLabel } from "@/components/ShortLabel";
import { SummarySheet, type SummaryRow } from "@/components/SummarySheet";
import type { Cell, ModelLabelMap, Party } from "@/lib/data";
import { orderParties } from "@/lib/order";

type Props = {
  parties: Party[];
  readings: Record<string, string>;
  cells: Cell[];
  positionTags: string[];
  modelLabels: ModelLabelMap;
  shugiinAsOf: string;
  sangiinAsOf: string;
};

function partyRow(party: Party, cell: Cell | undefined, showCategory: boolean): SummaryRow {
  return {
    id: party.id,
    anchor: `party-${party.id}`,
    name: party.name,
    shortName: party.short_name,
    preferFullName: true,
    tag: cell?.position_tag ?? "記録なし",
    summary: cell?.summary ?? "",
    cell,
    linkHref: `/parties/${party.id}`,
    linkText: `${party.name}のページを見る`,
    formerName: party.former_name ?? undefined,
    categoryNote: showCategory ? party.category : undefined,
  };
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
  const [open, setOpen] = useState<Record<string, boolean>>({});

  function toggle(id: string) {
    setOpen((current) => ({ ...current, [id]: !current[id] }));
  }

  function openParty(id: string) {
    setOpen((current) => ({ ...current, [id]: true }));
  }

  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (id.startsWith("party-")) openParty(id.slice("party-".length));
  }, []);

  const sorted = orderParties(parties, readings, order === "random" && seed == null ? "yomi" : order, seed ?? 0);
  const ordered = [...sorted.main, ...sorted.reference];
  const referenceIds = new Set(sorted.reference.map((party) => party.id));

  return (
    <>
      <section id="tag-index">
        <div className="tag-index-head">
          <h2>区分ごとの一覧</h2>
        </div>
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
                        {referenceIds.has(party.id) ? <span className="ref-note">（参考欄）</span> : null}
                      </span>
                    ))}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2>本表</h2>
        <div className="table-controls">
          <div className="table-controls-order">
            <OrderControls order={order} onChoose={choose} shugiinAsOf={shugiinAsOf} sangiinAsOf={sangiinAsOf} />
          </div>
          <div className="open-all">
            <button
              type="button"
              onClick={() => setOpen(Object.fromEntries(ordered.map((party) => [party.id, true])))}
            >
              すべて開く
            </button>
            <button type="button" onClick={() => setOpen({})}>
              すべて閉じる
            </button>
          </div>
        </div>
        <SummarySheet
          column="党"
          rows={sorted.main.map((party) => partyRow(party, byParty.get(party.id), false))}
          open={open}
          onToggle={toggle}
          modelLabels={modelLabels}
        />
      </section>

      <section>
        <h2>参考欄</h2>
        <p>議席はあるものの政党要件を満たさない団体と、清算手続き中の団体を載せています。</p>
        <SummarySheet
          column="党"
          rows={sorted.reference.map((party) => partyRow(party, byParty.get(party.id), true))}
          open={open}
          onToggle={toggle}
          modelLabels={modelLabels}
          desktopLabel="根拠を開く"
          phoneLabel="根拠を見る"
        />
      </section>
    </>
  );
}
