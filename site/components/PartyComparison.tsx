"use client";

import { useEffect, useMemo, useState } from "react";
import { PartyControls, usePartyQuery } from "@/components/PartyControls";
import { SummarySheet, type SummaryRow } from "@/components/SummarySheet";
import type { Cell, ModelLabelMap, Party } from "@/lib/data";
import { orderParties, type OrderMode } from "@/lib/order";

const MAIN_CATEGORY = "国政政党";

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
  const mainIds = useMemo(
    () => parties.filter((party) => party.category === MAIN_CATEGORY).map((party) => party.id),
    [parties],
  );
  const { query, commit, chooseOrder } = usePartyQuery({
    knownIds: mainIds,
    allowTag: true,
    defaultIncludeReference: true,
    enableFilter: true,
  });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const byParty = new Map(cells.map((cell) => [cell.party, cell]));
  const availableTags = [...positionTags];
  for (const party of parties) {
    const tag = byParty.get(party.id)?.position_tag ?? "記録なし";
    if (!availableTags.includes(tag)) availableTags.push(tag);
  }

  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (id.startsWith("party-")) {
      const partyId = id.slice("party-".length);
      setOpen((current) => ({ ...current, [partyId]: true }));
    }
  }, []);

  const orderMode: OrderMode = query.order === "random" && query.seed == null ? "yomi" : query.order === "tag" ? "yomi" : query.order;
  const sorted = orderParties(parties, readings, orderMode, query.seed ?? 0);
  const yomiSorted = orderParties(parties, readings, "yomi", 0);
  const hidden = new Set(query.hiddenIds);
  const visibleMain = sorted.main.filter((party) => !hidden.has(party.id));
  const visibleReference = query.includeReference ? sorted.reference : [];
  const visibleAll = [...visibleMain, ...visibleReference];
  const filtered = query.hiddenIds.length > 0 || !query.includeReference;
  const tagGroups: { tag: string; parties: Party[] }[] = [];
  if (query.order === "tag") {
    const used = new Set<string>();
    for (const tag of availableTags) {
      const matches = visibleMain.filter((party) => (byParty.get(party.id)?.position_tag ?? "記録なし") === tag);
      if (matches.length === 0) continue;
      tagGroups.push({ tag, parties: matches });
      for (const party of matches) used.add(party.id);
    }
    const leftovers = visibleMain.filter((party) => !used.has(party.id));
    if (leftovers.length > 0) tagGroups.push({ tag: "記録なし", parties: leftovers });
  }

  function toggleParty(partyId: string) {
    const next = new Set(query.hiddenIds);
    if (next.has(partyId)) next.delete(partyId);
    else next.add(partyId);
    commit({ ...query, hiddenIds: mainIds.filter((id) => next.has(id)) });
  }

  function resetFilters() {
    commit({ ...query, hiddenIds: [], includeReference: true });
  }

  function openAll() {
    setOpen(Object.fromEntries(visibleAll.map((party) => [party.id, true])));
  }

  function closeAll() {
    setOpen({});
  }

  function summaryControls() {
    return (
      <>
        <button type="button" className="party-ctrl-btn" onClick={openAll}>
          すべて開く
        </button>
        <button type="button" className="party-ctrl-btn" onClick={closeAll}>
          すべて閉じる
        </button>
      </>
    );
  }

  function tagOrderButton() {
    const active = query.order === "tag";
    return (
      <button
        type="button"
        className={active ? "party-ctrl-btn is-active" : "party-ctrl-btn"}
        aria-pressed={active}
        aria-label="区分ごとに並べる"
        onClick={() => chooseOrder(active ? "yomi" : "tag")}
      >
        ⇅
      </button>
    );
  }

  return (
    <>
      <section>
        <PartyControls
          order={query.order}
          onOrder={chooseOrder}
          shugiinAsOf={shugiinAsOf}
          sangiinAsOf={sangiinAsOf}
          allowTag
          filter={{
            parties: yomiSorted.main,
            hiddenIds: query.hiddenIds,
            onToggle: toggleParty,
            onSelectAll: () => commit({ ...query, hiddenIds: [] }),
            onClearAll: () => commit({ ...query, hiddenIds: mainIds }),
            includeReference: query.includeReference,
            defaultIncludeReference: true,
            onToggleReference: () => commit({ ...query, includeReference: !query.includeReference }),
          }}
          mobileExtra={summaryControls()}
        >
          {({ mobileBar, headerActions, popover }) => (
            <>
              {mobileBar}
              {popover}
              {filtered ? (
                <p className="filter-status" role="status">
                  <span>絞り込み中</span>
                  <button type="button" onClick={resetFilters}>
                    絞り込みを解除
                  </button>
                </p>
              ) : null}
              {query.order === "tag" ? (
                <>
                  <div className="sheet sheet-head-only" role="table">
                    <div className="sheet-head" role="row">
                      <span className="sheet-head-cell" role="columnheader">
                        <span>党</span>
                        <span className="sheet-head-actions">{headerActions}</span>
                      </span>
                      <span className="sheet-head-cell" role="columnheader">
                        <span>区分</span>
                        <span className="sheet-head-actions">{tagOrderButton()}</span>
                      </span>
                      <span className="sheet-head-cell" role="columnheader">
                        <span>要約</span>
                        <span className="sheet-head-actions">{summaryControls()}</span>
                      </span>
                      <span role="columnheader" />
                    </div>
                  </div>
                  {tagGroups.length === 0 ? (
                    <p>表示する党がありません。</p>
                  ) : (
                    tagGroups.map((group) => (
                      <div key={group.tag} className="tag-group-block">
                        <h3 className="tag-group-heading">
                          <span className={group.tag === "明記なし" ? "tag-unstated" : undefined}>{group.tag}</span>
                          <span className="tag-group-count">（{group.parties.length}）</span>
                        </h3>
                        <SummarySheet
                          column="党"
                          rows={group.parties.map((party) => partyRow(party, byParty.get(party.id), false))}
                          open={open}
                          onToggle={(id) => setOpen((current) => ({ ...current, [id]: !current[id] }))}
                          modelLabels={modelLabels}
                          hideHead
                        />
                      </div>
                    ))
                  )}
                </>
              ) : (
                <>
                  <SummarySheet
                    column="党"
                    rows={visibleMain.map((party) => partyRow(party, byParty.get(party.id), false))}
                    open={open}
                    onToggle={(id) => setOpen((current) => ({ ...current, [id]: !current[id] }))}
                    modelLabels={modelLabels}
                    columnControls={headerActions}
                    tagControls={tagOrderButton()}
                    summaryControls={summaryControls()}
                  />
                  {visibleMain.length === 0 ? <p>表示する党がありません。</p> : null}
                </>
              )}
            </>
          )}
        </PartyControls>
      </section>

      {query.includeReference ? (
        <section>
          <h2>参考欄</h2>
          <p>議席はあるものの政党要件を満たさない団体と、清算手続き中の団体を載せています。</p>
          {visibleReference.length === 0 ? (
            <p>表示する団体がありません。</p>
          ) : (
            <SummarySheet
              column="党"
              rows={visibleReference.map((party) => partyRow(party, byParty.get(party.id), true))}
              open={open}
              onToggle={(id) => setOpen((current) => ({ ...current, [id]: !current[id] }))}
              modelLabels={modelLabels}
            />
          )}
        </section>
      ) : null}
    </>
  );
}
