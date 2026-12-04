"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

function readTagParams(availableTags: readonly string[]): {
  groupByTag: boolean;
  selectedTags: string[] | null;
} {
  const params = new URLSearchParams(window.location.search);
  const groupByTag = params.get("group") === "tag" || params.get("order") === "tag";
  let selectedTags: string[] | null = null;
  if (params.has("tags")) {
    const allowed = new Set(availableTags);
    selectedTags = (params.get("tags") ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "" && allowed.has(tag));
  }
  return { groupByTag, selectedTags };
}

function writeTagParams(groupByTag: boolean, selectedTags: string[] | null) {
  const url = new URL(window.location.href);
  if (url.searchParams.get("order") === "tag") {
    url.searchParams.delete("order");
  }
  if (groupByTag) url.searchParams.set("group", "tag");
  else url.searchParams.delete("group");
  if (selectedTags !== null) url.searchParams.set("tags", selectedTags.join(","));
  else url.searchParams.delete("tags");
  const search = url.searchParams.toString().replace(/%2C/g, ",");
  window.history.replaceState(null, "", `${url.pathname}${search ? `?${search}` : ""}${url.hash}`);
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
    allowTag: false,
    defaultIncludeReference: true,
    enableFilter: true,
  });
  const [groupByTag, setGroupByTag] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[] | null>(null);
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const tagPopoverRef = useRef<HTMLDivElement>(null);
  const tagTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pendingTagFocusRef = useRef(false);

  const byParty = useMemo(() => new Map(cells.map((cell) => [cell.party, cell])), [cells]);
  const availableTags = useMemo(() => {
    const list = [...positionTags];
    for (const party of parties) {
      const tag = byParty.get(party.id)?.position_tag ?? "記録なし";
      if (!list.includes(tag)) list.push(tag);
    }
    return list;
  }, [positionTags, parties, byParty]);

  useEffect(() => {
    const sync = () => {
      const next = readTagParams(availableTags);
      setGroupByTag(next.groupByTag);
      setSelectedTags(next.selectedTags);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [availableTags]);

  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (id.startsWith("party-")) {
      const partyId = id.slice("party-".length);
      setOpen((current) => ({ ...current, [partyId]: true }));
    }
  }, []);

  useEffect(() => {
    if (!tagPopoverOpen) {
      if (pendingTagFocusRef.current) {
        pendingTagFocusRef.current = false;
        requestAnimationFrame(() => tagTriggerRef.current?.focus());
      }
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      pendingTagFocusRef.current = true;
      setTagPopoverOpen(false);
    };
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (tagPopoverRef.current?.contains(target) || tagTriggerRef.current?.contains(target)) return;
      pendingTagFocusRef.current = true;
      setTagPopoverOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onMouseDown);
    tagPopoverRef.current?.querySelector<HTMLButtonElement>(".order-buttons button")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [tagPopoverOpen]);

  const orderMode: OrderMode =
    query.order === "random" && query.seed == null ? "yomi" : query.order === "tag" ? "yomi" : query.order;
  const sorted = orderParties(parties, readings, orderMode, query.seed ?? 0);
  const yomiSorted = orderParties(parties, readings, "yomi", 0);
  const hidden = new Set(query.hiddenIds);
  const tagSet = selectedTags !== null ? new Set(selectedTags) : null;

  function matchesTag(party: Party): boolean {
    if (tagSet === null) return true;
    const tag = byParty.get(party.id)?.position_tag ?? "記録なし";
    return tagSet.has(tag);
  }

  const visibleMain = sorted.main.filter((party) => !hidden.has(party.id) && matchesTag(party));
  const visibleReference = query.includeReference ? sorted.reference.filter(matchesTag) : [];
  const visibleAll = [...visibleMain, ...visibleReference];
  const isTagFiltered = selectedTags !== null;
  const filtered = query.hiddenIds.length > 0 || !query.includeReference || isTagFiltered;

  const tagGroups: { tag: string; parties: Party[] }[] = [];
  if (groupByTag) {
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

  function toggleGroupByTag() {
    const next = !groupByTag;
    setGroupByTag(next);
    writeTagParams(next, selectedTags);
  }

  function updateTags(nextTags: string[] | null) {
    setSelectedTags(nextTags);
    writeTagParams(groupByTag, nextTags);
  }

  function toggleTagFilter(tag: string) {
    const current = new Set(selectedTags ?? availableTags);
    if (current.has(tag)) current.delete(tag);
    else current.add(tag);
    const ordered = availableTags.filter((entry) => current.has(entry));
    updateTags(ordered.length === availableTags.length ? null : ordered);
  }

  function resetFilters() {
    commit({ ...query, hiddenIds: [], includeReference: true });
    setSelectedTags(null);
    writeTagParams(groupByTag, null);
  }

  function toggleTagPopover(button: HTMLButtonElement) {
    if (tagPopoverOpen) {
      pendingTagFocusRef.current = true;
      setTagPopoverOpen(false);
      return;
    }
    tagTriggerRef.current = button;
    setTagPopoverOpen(true);
  }

  function closeTagPopover() {
    pendingTagFocusRef.current = true;
    setTagPopoverOpen(false);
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

  function tagControls() {
    return (
      <>
        <button
          type="button"
          className={groupByTag ? "party-ctrl-btn is-active" : "party-ctrl-btn"}
          aria-pressed={groupByTag}
          aria-label="区分ごとにまとめる"
          onClick={toggleGroupByTag}
        >
          ⇅ 区分ごと
        </button>
        <button
          type="button"
          className={isTagFiltered ? "party-ctrl-btn is-active" : "party-ctrl-btn"}
          aria-expanded={tagPopoverOpen}
          aria-label={isTagFiltered ? "区分で絞り込む（絞り込み中）" : "区分で絞り込む"}
          onClick={(event) => toggleTagPopover(event.currentTarget)}
        >
          ▽ 絞込
        </button>
      </>
    );
  }

  const mobileExtra = (
    <>
      <button
        type="button"
        className={groupByTag || isTagFiltered ? "party-ctrl-btn is-active" : "party-ctrl-btn"}
        aria-expanded={tagPopoverOpen}
        onClick={(event) => toggleTagPopover(event.currentTarget)}
      >
        ▽ 区分
      </button>
      <button type="button" className="party-ctrl-btn" onClick={openAll}>
        全開
      </button>
      <button type="button" className="party-ctrl-btn" onClick={closeAll}>
        全閉
      </button>
    </>
  );

  const tagPopoverNode = tagPopoverOpen ? (
    <div className="party-controls-popover" ref={tagPopoverRef} role="region" aria-label="区分の絞り込み">
      <div className="party-controls-head">
        <span className="party-controls-title">区分で絞り込み</span>
        <button
          type="button"
          className="party-controls-close"
          aria-label="区分の絞り込みを閉じる"
          onClick={closeTagPopover}
        >
          ×
        </button>
      </div>
      <div className="order-buttons party-controls-bulk">
        <button type="button" onClick={() => updateTags(null)}>
          すべて選ぶ
        </button>
        <button type="button" onClick={() => updateTags([])}>
          すべて外す
        </button>
        <button
          type="button"
          className="tag-group-mobile-toggle"
          aria-pressed={groupByTag}
          onClick={toggleGroupByTag}
        >
          区分ごとにまとめる
        </button>
      </div>
      <div className="order-buttons">
        {availableTags.map((tag) => {
          const pressed = tagSet === null || tagSet.has(tag);
          return (
            <button key={tag} type="button" aria-pressed={pressed} onClick={() => toggleTagFilter(tag)}>
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <>
      <section>
        <PartyControls
          order={query.order}
          onOrder={chooseOrder}
          shugiinAsOf={shugiinAsOf}
          sangiinAsOf={sangiinAsOf}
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
          mobileExtra={mobileExtra}
        >
          {({ mobileBar, headerActions, popover }) => (
            <>
              {mobileBar}
              {popover}
              {tagPopoverNode}
              {filtered ? (
                <p className="filter-status" role="status">
                  <span>
                    絞り込み中：{visibleAll.length}件表示（全{parties.length}党中）
                  </span>
                  <button type="button" onClick={resetFilters}>
                    絞り込みを解除
                  </button>
                </p>
              ) : null}
              {groupByTag ? (
                <>
                  <div className="sheet sheet-head-only" role="table">
                    <div className="sheet-head" role="row">
                      <span className="sheet-head-cell" role="columnheader">
                        <span>党</span>
                        <span className="sheet-head-actions">{headerActions}</span>
                      </span>
                      <span className="sheet-head-cell" role="columnheader">
                        <span>区分</span>
                        <span className="sheet-head-actions">{tagControls()}</span>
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
                    tagControls={tagControls()}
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
