"use client";

import { useEffect, useRef, useState } from "react";
import { criterion } from "@/components/partyOrder";
import { ShortLabel } from "@/components/ShortLabel";
import { SummarySheet, type SummaryRow } from "@/components/SummarySheet";
import type { Cell, ModelLabelMap, Party } from "@/lib/data";
import { orderParties, type OrderMode } from "@/lib/order";

type ItemOrderMode = OrderMode | "tag";

const ITEM_ORDER_OPTIONS: { id: ItemOrderMode; label: string }[] = [
  { id: "yomi", label: "五十音順" },
  { id: "seats", label: "議席数順" },
  { id: "random", label: "ランダム" },
  { id: "tag", label: "区分ごと" },
];

type Props = {
  parties: Party[];
  readings: Record<string, string>;
  cells: Cell[];
  positionTags: string[];
  modelLabels: ModelLabelMap;
  shugiinAsOf: string;
  sangiinAsOf: string;
};

function newSeed(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] % 1000000000;
}

function readItemQuery(allIds: Set<string>): {
  order: ItemOrderMode;
  seed: number | null;
  hiddenIds: string[];
} {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("order");
  let order: ItemOrderMode = "yomi";
  let seed: number | null = null;
  if (raw === "seats") order = "seats";
  else if (raw === "tag") order = "tag";
  else if (raw === "random") {
    order = "random";
    const seedRaw = params.get("seed");
    seed = seedRaw && /^\d+$/.test(seedRaw) ? Number(seedRaw) : null;
  }
  const hiddenIds = (params.get("hide") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== "" && allIds.has(id));
  return { order, seed, hiddenIds };
}

function writeItemQuery(order: ItemOrderMode, seed: number | null, hiddenIds: string[]) {
  const url = new URL(window.location.href);
  if (order === "yomi") url.searchParams.delete("order");
  else url.searchParams.set("order", order);
  if (order === "random" && seed != null) url.searchParams.set("seed", String(seed));
  else url.searchParams.delete("seed");
  if (hiddenIds.length > 0) url.searchParams.set("hide", hiddenIds.join(","));
  else url.searchParams.delete("hide");
  window.history.replaceState(null, "", url);
}

function itemCriterion(order: ItemOrderMode, shugiinAsOf: string, sangiinAsOf: string): string {
  if (order === "tag") {
    return "区分ごと：本表の党を区分ごとにまとめて表示します（区分の中は五十音順）。参考欄の党は最後にまとめます。";
  }
  return criterion(order, shugiinAsOf, sangiinAsOf);
}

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
  const [order, setOrder] = useState<ItemOrderMode>("yomi");
  const [seed, setSeed] = useState<number | null>(null);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [popover, setPopover] = useState<"order" | "filter" | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRef = useRef(false);

  const byParty = new Map(cells.map((cell) => [cell.party, cell]));

  useEffect(() => {
    const allIds = new Set(parties.map((party) => party.id));
    const apply = () => {
      const current = readItemQuery(allIds);
      if (current.order === "random" && current.seed == null) {
        const nextSeed = newSeed();
        setOrder("random");
        setSeed(nextSeed);
        setHiddenIds(current.hiddenIds);
        writeItemQuery("random", nextSeed, current.hiddenIds);
        return;
      }
      setOrder(current.order);
      setSeed(current.seed);
      setHiddenIds(current.hiddenIds);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, [parties]);

  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (id.startsWith("party-")) {
      const partyId = id.slice("party-".length);
      setOpen((current) => ({ ...current, [partyId]: true }));
    }
  }, []);

  useEffect(() => {
    if (!popover) {
      if (pendingFocusRef.current) {
        pendingFocusRef.current = false;
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      pendingFocusRef.current = true;
      setPopover(null);
    };
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      pendingFocusRef.current = true;
      setPopover(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onMouseDown);
    popoverRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [popover]);

  function toggleRow(id: string) {
    setOpen((current) => ({ ...current, [id]: !current[id] }));
  }

  function openPopover(kind: "order" | "filter", button: HTMLButtonElement | null) {
    if (popover === kind) {
      pendingFocusRef.current = true;
      setPopover(null);
      return;
    }
    triggerRef.current = button;
    setPopover(kind);
  }

  function closePopover() {
    pendingFocusRef.current = true;
    setPopover(null);
  }

  function chooseOrder(next: ItemOrderMode) {
    if (next === "random") {
      const nextSeed = newSeed();
      setOrder("random");
      setSeed(nextSeed);
      writeItemQuery("random", nextSeed, hiddenIds);
      return;
    }
    setOrder(next);
    setSeed(null);
    writeItemQuery(next, null, hiddenIds);
  }

  function updateHidden(nextHidden: string[]) {
    setHiddenIds(nextHidden);
    writeItemQuery(order, seed, nextHidden);
  }

  function togglePartyFilter(partyId: string) {
    const next = new Set(hiddenIds);
    if (next.has(partyId)) next.delete(partyId);
    else next.add(partyId);
    updateHidden(parties.map((party) => party.id).filter((id) => next.has(id)));
  }

  function selectAllParties() {
    updateHidden([]);
  }

  function clearAllParties() {
    updateHidden(parties.map((party) => party.id));
  }

  const baseOrder: OrderMode =
    order === "tag" ? "yomi" : order === "random" && seed == null ? "yomi" : order;
  const sorted = orderParties(parties, readings, baseOrder, seed ?? 0);
  const yomiSorted = orderParties(parties, readings, "yomi", 0);
  const hiddenSet = new Set(hiddenIds);
  const visibleMain = sorted.main.filter((party) => !hiddenSet.has(party.id));
  const visibleReference = sorted.reference.filter((party) => !hiddenSet.has(party.id));
  const visibleAll = [...visibleMain, ...visibleReference];
  const isFiltered = hiddenIds.length > 0;
  const orderLabel = ITEM_ORDER_OPTIONS.find((option) => option.id === order)?.label ?? "五十音順";

  const tagGroups: { tag: string; parties: Party[] }[] = [];
  if (order === "tag") {
    const used = new Set<string>();
    for (const tag of positionTags) {
      const matches = visibleMain.filter((party) => (byParty.get(party.id)?.position_tag ?? "記録なし") === tag);
      if (matches.length > 0) {
        tagGroups.push({ tag, parties: matches });
        for (const p of matches) used.add(p.id);
      }
    }
    const leftovers = visibleMain.filter((party) => !used.has(party.id));
    if (leftovers.length > 0) {
      tagGroups.push({ tag: "記録なし", parties: leftovers });
    }
  }

  const partyHeaderControls = (
    <>
      <button
        type="button"
        className={order !== "yomi" ? "sheet-head-btn is-active" : "sheet-head-btn"}
        aria-expanded={popover === "order"}
        aria-label={`並び順を変更（現在：${orderLabel}）`}
        onClick={(event) => openPopover("order", event.currentTarget)}
      >
        ⇅ {orderLabel}
      </button>
      <button
        type="button"
        className={isFiltered ? "sheet-head-btn is-active" : "sheet-head-btn"}
        aria-expanded={popover === "filter"}
        aria-label={isFiltered ? `党を絞り込む（${visibleAll.length}件表示中）` : "党を絞り込む"}
        onClick={(event) => openPopover("filter", event.currentTarget)}
      >
        ▽ 絞込
      </button>
    </>
  );

  const summaryHeaderControls = (
    <>
      <button
        type="button"
        className="sheet-head-btn"
        onClick={() => setOpen(Object.fromEntries(visibleAll.map((party) => [party.id, true])))}
      >
        すべて開く
      </button>
      <button type="button" className="sheet-head-btn" onClick={() => setOpen({})}>
        すべて閉じる
      </button>
    </>
  );

  return (
    <>
      <section>
        <h2>本表</h2>

        <div className="item-table-bar-wrap">
          <div className="item-mobile-controls" role="toolbar" aria-label="表の操作">
            <button
              type="button"
              className={order !== "yomi" ? "is-active" : undefined}
              aria-expanded={popover === "order"}
              onClick={(event) => openPopover("order", event.currentTarget)}
            >
              ⇅ {orderLabel}
            </button>
            <button
              type="button"
              className={isFiltered ? "is-active" : undefined}
              aria-expanded={popover === "filter"}
              onClick={(event) => openPopover("filter", event.currentTarget)}
            >
              ▽ 党{isFiltered ? ` (${visibleAll.length})` : ""}
            </button>
            <button
              type="button"
              onClick={() => setOpen(Object.fromEntries(visibleAll.map((party) => [party.id, true])))}
            >
              すべて開く
            </button>
            <button type="button" onClick={() => setOpen({})}>
              すべて閉じる
            </button>
          </div>

          {popover === "order" ? (
            <div className="item-popover" ref={popoverRef} role="region" aria-label="並び順">
              <div className="item-popover-head">
                <span className="item-popover-title">並び順</span>
                <button
                  type="button"
                  className="item-popover-close"
                  aria-label="並び順を閉じる"
                  onClick={closePopover}
                >
                  ×
                </button>
              </div>
              <div className="order-buttons">
                {ITEM_ORDER_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={order === option.id}
                    onClick={() => chooseOrder(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="item-popover-note">{itemCriterion(order, shugiinAsOf, sangiinAsOf)}</p>
            </div>
          ) : null}

          {popover === "filter" ? (
            <div className="item-popover" ref={popoverRef} role="region" aria-label="党の絞り込み">
              <div className="item-popover-head">
                <span className="item-popover-title">党の絞り込み</span>
                <button
                  type="button"
                  className="item-popover-close"
                  aria-label="党の絞り込みを閉じる"
                  onClick={closePopover}
                >
                  ×
                </button>
              </div>
              <div className="order-buttons item-popover-bulk">
                <button type="button" onClick={selectAllParties}>
                  すべて選ぶ
                </button>
                <button type="button" onClick={clearAllParties}>
                  すべて外す
                </button>
              </div>
              <div className="order-buttons">
                {yomiSorted.main.map((party) => (
                  <button
                    key={party.id}
                    type="button"
                    aria-pressed={!hiddenSet.has(party.id)}
                    onClick={() => togglePartyFilter(party.id)}
                  >
                    <ShortLabel name={party.name} shortName={party.short_name} />
                  </button>
                ))}
              </div>
              {yomiSorted.reference.length > 0 ? (
                <>
                  <p className="item-popover-sub">参考欄</p>
                  <div className="order-buttons">
                    {yomiSorted.reference.map((party) => (
                      <button
                        key={party.id}
                        type="button"
                        aria-pressed={!hiddenSet.has(party.id)}
                        onClick={() => togglePartyFilter(party.id)}
                      >
                        <ShortLabel name={party.name} shortName={party.short_name} />
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

          {isFiltered ? (
            <p className="filter-status" role="status">
              <span>
                絞り込み中：{visibleAll.length}件表示（全{parties.length}党中）
              </span>
              <button type="button" onClick={selectAllParties}>
                絞り込みを解除
              </button>
            </p>
          ) : null}

          {order === "tag" ? (
            <>
              <div className="sheet sheet-head-only" role="table">
                <div className="sheet-head" role="row">
                  <span className="sheet-head-cell" role="columnheader">
                    <span>党</span>
                    <span className="sheet-head-actions">{partyHeaderControls}</span>
                  </span>
                  <span role="columnheader">区分</span>
                  <span className="sheet-head-cell" role="columnheader">
                    <span>要約</span>
                    <span className="sheet-head-actions">{summaryHeaderControls}</span>
                  </span>
                  <span role="columnheader" />
                </div>
              </div>
              {visibleMain.length === 0 ? (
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
                      onToggle={toggleRow}
                      modelLabels={modelLabels}
                      hideHead
                    />
                  </div>
                ))
              )}
            </>
          ) : visibleMain.length === 0 ? (
            <>
              <div className="sheet sheet-head-only" role="table">
                <div className="sheet-head" role="row">
                  <span className="sheet-head-cell" role="columnheader">
                    <span>党</span>
                    <span className="sheet-head-actions">{partyHeaderControls}</span>
                  </span>
                  <span role="columnheader">区分</span>
                  <span className="sheet-head-cell" role="columnheader">
                    <span>要約</span>
                    <span className="sheet-head-actions">{summaryHeaderControls}</span>
                  </span>
                  <span role="columnheader" />
                </div>
              </div>
              <p>表示する党がありません。</p>
            </>
          ) : (
            <SummarySheet
              column="党"
              rows={visibleMain.map((party) => partyRow(party, byParty.get(party.id), false))}
              open={open}
              onToggle={toggleRow}
              modelLabels={modelLabels}
              columnControls={partyHeaderControls}
              summaryControls={summaryHeaderControls}
            />
          )}
        </div>
      </section>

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
            onToggle={toggleRow}
            modelLabels={modelLabels}
          />
        )}
      </section>
    </>
  );
}
