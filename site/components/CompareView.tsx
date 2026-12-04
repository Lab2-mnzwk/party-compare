"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ORDER_OPTIONS, OrderControls } from "@/components/partyOrder";
import { ShortLabel } from "@/components/ShortLabel";
import { VerificationLine } from "@/components/VerificationLine";
import type { ModelLabelMap, Party } from "@/lib/data";
import {
  defaultCompareQuery,
  isCompareFiltered,
  matchingCategory,
  parseCompareSearch,
  writeCompareSearch,
  type ComparePick,
  type CompareQueryState,
} from "@/lib/compareQuery";
import { formatDate, missingCellLabel, missingVerificationLabel } from "@/lib/labels";
import { orderParties, type OrderMode } from "@/lib/order";

const MAIN_CATEGORY = "国政政党";

type CompareItem = {
  id: string;
  name: string;
  short_name: string;
};

type CompareGroup = {
  category: string;
  items: CompareItem[];
};

type CompareSource = {
  url: string;
  title: string;
  publisher: string;
  source_type: string;
  published_at: string | null;
  excerpt?: string;
};

type CompareCell = {
  party: string;
  item: string;
  summary: string;
  position_tag: string;
  sources: CompareSource[];
  status: string;
  checked_at: string | null;
  researcher: string | null;
  verifier: string | null;
};

function newSeed(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] % 1000000000;
}

function mainIdsOf(parties: Party[]): string[] {
  return parties.filter((party) => party.category === MAIN_CATEGORY).map((party) => party.id);
}

function referenceIdsOf(parties: Party[]): string[] {
  return parties.filter((party) => party.category !== MAIN_CATEGORY).map((party) => party.id);
}

function cellKey(partyId: string, itemId: string): string {
  return `${partyId}:${itemId}`;
}

export function CompareView({
  groups,
  parties,
  readings,
  cells,
  modelLabels,
  formUrl,
  shugiinAsOf,
  sangiinAsOf,
}: {
  groups: CompareGroup[];
  parties: Party[];
  readings: Record<string, string>;
  cells: CompareCell[];
  modelLabels: ModelLabelMap;
  formUrl: string;
  shugiinAsOf: string;
  sangiinAsOf: string;
}) {
  const [query, setQuery] = useState<CompareQueryState>(() => defaultCompareQuery(groups));
  const [popover, setPopover] = useState<"order" | "items" | "parties" | null>(null);
  const [hasMoreRight, setHasMoreRight] = useState(false);
  const [focusedPartyId, setFocusedPartyId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const detailHeadingRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef(new Map<string, HTMLButtonElement>());
  const rowHeaderRefs = useRef(new Map<string, HTMLTableCellElement>());
  const pendingCellFocusRef = useRef<string | null>(null);
  const pendingPanelFocusRef = useRef(false);

  useEffect(() => {
    if (!popover) {
      if (pendingPanelFocusRef.current) {
        pendingPanelFocusRef.current = false;
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      pendingPanelFocusRef.current = true;
      setPopover(null);
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      pendingPanelFocusRef.current = true;
      setPopover(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [popover]);

  useEffect(() => {
    const parsed = parseCompareSearch(
      window.location.search,
      groups,
      mainIdsOf(parties),
      referenceIdsOf(parties),
    );
    const focusRaw = new URLSearchParams(window.location.search).get("focus")?.trim() ?? "";
    const focusMatch = parties.find((party) => party.id === focusRaw)?.id ?? null;
    if (focusMatch) {
      setFocusedPartyId(focusMatch);
    }
    if (parsed.order === "random" && parsed.seed == null) {
      const next = { ...parsed, seed: newSeed() };
      setQuery(next);
      writeCompareSearch(next, groups);
      return;
    }
    setQuery(parsed);
  }, [groups, parties]);

  function commit(next: CompareQueryState) {
    setQuery(next);
    writeCompareSearch(next, groups);
  }

  function chooseCategory(category: string) {
    const items = groups.find((group) => group.category === category)?.items ?? [];
    commit({ ...query, category, itemIds: items.map((item) => item.id), pick: null });
  }

  function toggleItem(itemId: string) {
    const allItems = groups.flatMap((group) => group.items);
    const pickedIds = new Set(query.itemIds);
    if (pickedIds.has(itemId)) pickedIds.delete(itemId);
    else pickedIds.add(itemId);
    const nextItemIds = allItems.map((item) => item.id).filter((id) => pickedIds.has(id));
    const nextPick = query.pick && nextItemIds.includes(query.pick.itemId) ? query.pick : null;
    commit({
      ...query,
      category: matchingCategory(nextItemIds, groups) ?? "",
      itemIds: nextItemIds,
      pick: nextPick,
    });
  }

  function selectAllItems() {
    const nextItemIds = groups.flatMap((group) => group.items.map((item) => item.id));
    commit({
      ...query,
      category: matchingCategory(nextItemIds, groups) ?? "",
      itemIds: nextItemIds,
    });
  }

  function clearAllItems() {
    commit({
      ...query,
      category: "",
      itemIds: [],
      pick: null,
    });
  }

  function toggleParty(partyId: string) {
    const hidden = new Set(query.hiddenIds);
    if (hidden.has(partyId)) hidden.delete(partyId);
    else hidden.add(partyId);
    const nextHidden = mainIdsOf(parties).filter((id) => hidden.has(id));
    const nextPick = query.pick && nextHidden.includes(query.pick.partyId) ? null : query.pick;
    commit({
      ...query,
      hiddenIds: nextHidden,
      pick: nextPick,
    });
  }

  function selectAllParties() {
    commit({
      ...query,
      hiddenIds: [],
    });
  }

  function clearAllParties() {
    commit({
      ...query,
      hiddenIds: mainIdsOf(parties),
      includeReference: false,
      pick: null,
    });
  }

  function resetFilters() {
    commit(defaultCompareQuery(groups));
  }

  function chooseOrder(next: OrderMode) {
    if (next === "random") {
      commit({ ...query, order: "random", seed: newSeed() });
      return;
    }
    commit({ ...query, order: next, seed: null });
  }

  const orderMode: OrderMode = query.order === "random" && query.seed == null ? "yomi" : query.order;
  const sorted = orderParties(parties, readings, orderMode, query.seed ?? 0);
  const hidden = new Set(query.hiddenIds);
  const visibleMain = sorted.main.filter((party) => !hidden.has(party.id));
  const visibleReference = query.includeReference ? sorted.reference : [];
  const visible = [...visibleMain, ...visibleReference];
  const allItems = groups.flatMap((group) => group.items);
  const shownItems = allItems.filter((item) => query.itemIds.includes(item.id));
  const activeCategory = matchingCategory(query.itemIds, groups);
  const cellMap = new Map(cells.map((cell) => [`${cell.party}:${cell.item}`, cell]));

  const activePick: ComparePick | null =
    query.pick &&
    visible.some((party) => party.id === query.pick?.partyId) &&
    shownItems.some((item) => item.id === query.pick?.itemId)
      ? query.pick
      : null;
  const activeParty = visible.find((party) => party.id === activePick?.partyId) ?? null;
  const activeItem = shownItems.find((item) => item.id === activePick?.itemId) ?? null;
  const activeCell = activeParty && activeItem ? cellMap.get(`${activeParty.id}:${activeItem.id}`) : undefined;
  const sameTagParties =
    activeItem && activeCell
      ? visible.filter((party) => cellMap.get(`${party.id}:${activeItem.id}`)?.position_tag === activeCell.position_tag)
      : [];
  const detailOpen = activeParty != null && activeItem != null;
  const orderLabel = ORDER_OPTIONS.find((option) => option.id === query.order)?.label ?? "五十音順";
  const filtered = isCompareFiltered(query, groups);

  function closeDetail(restoreFocus = true) {
    const prev = activePick;
    if (restoreFocus && prev) {
      pendingCellFocusRef.current = cellKey(prev.partyId, prev.itemId);
    }
    commit({ ...query, pick: null });
  }

  function handlePick(next: ComparePick) {
    setFocusedPartyId(null);
    if (activePick && activePick.partyId === next.partyId && activePick.itemId === next.itemId) {
      closeDetail(true);
      return;
    }
    commit({ ...query, pick: next });
  }

  function openPopover(kind: "order" | "items" | "parties", button: HTMLButtonElement | null) {
    if (popover === kind) {
      pendingPanelFocusRef.current = true;
      setPopover(null);
      return;
    }
    triggerRef.current = button;
    setPopover(kind);
  }

  function closePanel() {
    pendingPanelFocusRef.current = true;
    setPopover(null);
  }

  useEffect(() => {
    if (detailOpen) return;
    const key = pendingCellFocusRef.current;
    if (!key) return;
    pendingCellFocusRef.current = null;
    requestAnimationFrame(() => {
      cellRefs.current.get(key)?.focus({ preventScroll: true });
    });
  }, [detailOpen]);

  useEffect(() => {
    if (!detailOpen || !activePick) return;
    const frame = requestAnimationFrame(() => {
      detailHeadingRef.current?.focus({ preventScroll: true });
      if (window.matchMedia("(min-width: 768px)").matches) {
        const scrollEl = scrollRef.current;
        const detailEl = detailRef.current;
        const cellEl = cellRefs.current.get(cellKey(activePick.partyId, activePick.itemId));
        if (scrollEl && detailEl && cellEl) {
          const detailRect = detailEl.getBoundingClientRect();
          const cellRect = cellEl.getBoundingClientRect();
          const gap = 16;
          if (cellRect.right > detailRect.left - gap) {
            scrollEl.scrollBy({ left: cellRect.right - (detailRect.left - gap), behavior: "smooth" });
          }
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [detailOpen, activePick?.partyId, activePick?.itemId]);

  useEffect(() => {
    if (!detailOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || popover !== null) return;
      closeDetail(true);
    };
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (detailRef.current?.contains(target)) return;
      if (tableRef.current?.contains(target)) return;
      closeDetail(true);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onMouseDown);
    };
  });

  useEffect(() => {
    if (!focusedPartyId) return;
    const headerEl = rowHeaderRefs.current.get(focusedPartyId);
    if (!headerEl) return;
    const frame = requestAnimationFrame(() => {
      headerEl.scrollIntoView({ behavior: "smooth", block: "center" });
      headerEl.focus({ preventScroll: true });
    });
    const timer = window.setTimeout(() => {
      setFocusedPartyId(null);
    }, 3500);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [focusedPartyId, visible.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      setHasMoreRight(false);
      return;
    }
    const update = () => {
      setHasMoreRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [shownItems.length, visible.length, detailOpen]);

  return (
    <div className="compare-page">
      <h1>比較表</h1>
      <div className="compare-layout">
        <div className="compare-toolbar">
          <div className="order-buttons" role="group" aria-label="分野">
            {groups.map((group) => (
              <button
                key={group.category}
                type="button"
                aria-pressed={activeCategory === group.category}
                onClick={() => chooseCategory(group.category)}
              >
                {group.category}
              </button>
            ))}
          </div>
          <div className="compare-status-wrap">
            <p className="compare-status">
              <span>
                表示中：項目 {shownItems.length}件・党 {visible.length}件
              </span>
              <button
                type="button"
                className={query.order !== "yomi" ? "is-active" : undefined}
                aria-expanded={popover === "order"}
                onClick={(event) => openPopover("order", event.currentTarget)}
              >
                ⇅ {orderLabel}
              </button>
              <button
                type="button"
                className={activeCategory === null ? "is-active" : undefined}
                aria-expanded={popover === "items"}
                onClick={(event) => openPopover("items", event.currentTarget)}
              >
                ▽ 項目
              </button>
              <button
                type="button"
                className={query.hiddenIds.length > 0 || query.includeReference ? "is-active" : undefined}
                aria-expanded={popover === "parties"}
                onClick={(event) => openPopover("parties", event.currentTarget)}
              >
                ▽ 党
              </button>
              {filtered ? (
                <button type="button" onClick={resetFilters}>
                  絞り込みを解除
                </button>
              ) : null}
            </p>
            {popover === "order" ? (
              <div className="compare-panel" ref={panelRef} role="region" aria-label="並び順">
                <div className="compare-panel-head">
                  <span className="compare-panel-title">並び順</span>
                  <button
                    type="button"
                    className="compare-close"
                    aria-label="並び順を閉じる"
                    onClick={closePanel}
                  >
                    ×
                  </button>
                </div>
                <OrderControls order={query.order} onChoose={chooseOrder} shugiinAsOf={shugiinAsOf} sangiinAsOf={sangiinAsOf} />
              </div>
            ) : null}
            {popover === "items" ? (
              <div className="compare-panel" ref={panelRef} role="region" aria-label="項目の絞り込み">
                <div className="compare-panel-head">
                  <span className="compare-panel-title">項目で絞り込み</span>
                  <button
                    type="button"
                    className="compare-close"
                    aria-label="項目の絞り込みを閉じる"
                    onClick={closePanel}
                  >
                    ×
                  </button>
                </div>
                <div className="order-buttons compare-bulk-actions">
                  <button type="button" onClick={selectAllItems}>
                    すべて選ぶ
                  </button>
                  <button type="button" onClick={clearAllItems}>
                    すべて外す
                  </button>
                </div>
                {groups.map((group) => (
                  <div key={group.category} className="compare-item-group">
                    <p className="compare-item-group-label">{group.category}</p>
                    <div className="order-buttons">
                      {group.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={query.itemIds.includes(item.id)}
                          onClick={() => toggleItem(item.id)}
                        >
                          <ShortLabel name={item.name} shortName={item.short_name} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {popover === "parties" ? (
              <div className="compare-panel" ref={panelRef} role="region" aria-label="党の絞り込み">
                <div className="compare-panel-head">
                  <span className="compare-panel-title">党で絞り込み</span>
                  <button
                    type="button"
                    className="compare-close"
                    aria-label="党の絞り込みを閉じる"
                    onClick={closePanel}
                  >
                    ×
                  </button>
                </div>
                <div className="order-buttons compare-bulk-actions">
                  <button type="button" onClick={selectAllParties}>
                    すべて選ぶ
                  </button>
                  <button type="button" onClick={clearAllParties}>
                    すべて外す
                  </button>
                </div>
                <div className="order-buttons">
                  {sorted.main.map((party) => (
                    <button
                      key={party.id}
                      type="button"
                      aria-pressed={!hidden.has(party.id)}
                      onClick={() => toggleParty(party.id)}
                    >
                      <ShortLabel name={party.name} shortName={party.short_name} />
                    </button>
                  ))}
                </div>
                <div className="order-buttons compare-ref-row">
                  <button
                    type="button"
                    aria-pressed={query.includeReference}
                    onClick={() => commit({ ...query, includeReference: !query.includeReference })}
                  >
                    参考欄を含める
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="compare-table-column" id="compare-table">
          {shownItems.length === 0 ? <p>表示する項目がありません。</p> : null}
          {visible.length === 0 ? <p>表示する党がありません。</p> : null}
          {shownItems.length > 0 && visible.length > 0 ? (
            <div className={hasMoreRight ? "compare-scroll-wrap has-more-right" : "compare-scroll-wrap"}>
              <div className="compare-scroll" ref={scrollRef}>
                <div className="compare-scroll-inner">
                  <table className="compare-table" ref={tableRef}>
                  <thead>
                    <tr>
                      <th className="party-col" scope="col">
                        党
                      </th>
                      {shownItems.map((item) => (
                        <th key={item.id} scope="col">
                          <ShortLabel name={item.name} shortName={item.short_name} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleMain.map((party) => (
                      <PartyRow
                        key={party.id}
                        party={party}
                        items={shownItems}
                        cellMap={cellMap}
                        active={activePick}
                        activeTag={activeCell?.position_tag ?? null}
                        focused={focusedPartyId === party.id}
                        onPick={handlePick}
                        registerCell={(itemId, el) => {
                          const key = cellKey(party.id, itemId);
                          if (el) cellRefs.current.set(key, el);
                          else cellRefs.current.delete(key);
                        }}
                        registerRowHeader={(el) => {
                          if (el) rowHeaderRefs.current.set(party.id, el);
                          else rowHeaderRefs.current.delete(party.id);
                        }}
                      />
                    ))}
                    {visibleReference.length > 0 ? (
                      <tr>
                        <th className="party-col" scope="row">
                          参考欄
                        </th>
                        <td colSpan={shownItems.length} />
                      </tr>
                    ) : null}
                    {visibleReference.map((party) => (
                      <PartyRow
                        key={party.id}
                        party={party}
                        items={shownItems}
                        cellMap={cellMap}
                        active={activePick}
                        activeTag={activeCell?.position_tag ?? null}
                        focused={focusedPartyId === party.id}
                        onPick={handlePick}
                        registerCell={(itemId, el) => {
                          const key = cellKey(party.id, itemId);
                          if (el) cellRefs.current.set(key, el);
                          else cellRefs.current.delete(key);
                        }}
                        registerRowHeader={(el) => {
                          if (el) rowHeaderRefs.current.set(party.id, el);
                          else rowHeaderRefs.current.delete(party.id);
                        }}
                      />
                    ))}
                  </tbody>
                  </table>
                  {detailOpen ? <div className="compare-scroll-pad" aria-hidden="true" /> : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {detailOpen && activeParty && activeItem ? (
          <>
            <div
              className="compare-detail-backdrop"
              aria-hidden="true"
              onClick={() => closeDetail(true)}
            />
            <aside id="compare-detail" ref={detailRef} className="compare-detail" aria-live="polite">
              <div className="compare-detail-head">
                <h2>詳細</h2>
                <button
                  type="button"
                  className="compare-close"
                  aria-label="詳細を閉じる"
                  onClick={() => closeDetail(true)}
                >
                  ×
                </button>
              </div>
              <DetailBody
                party={activeParty}
                item={activeItem}
                cell={activeCell}
                sameTagParties={sameTagParties}
                modelLabels={modelLabels}
                formUrl={formUrl}
                headingRef={detailHeadingRef}
              />
            </aside>
          </>
        ) : null}
      </div>
    </div>
  );
}

function PartyRow({
  party,
  items,
  cellMap,
  active,
  activeTag,
  focused,
  onPick,
  registerCell,
  registerRowHeader,
}: {
  party: Party;
  items: CompareItem[];
  cellMap: Map<string, CompareCell>;
  active: ComparePick | null;
  activeTag: string | null;
  focused: boolean;
  onPick: (pick: ComparePick) => void;
  registerCell: (itemId: string, el: HTMLButtonElement | null) => void;
  registerRowHeader: (el: HTMLTableCellElement | null) => void;
}) {
  return (
    <tr className={focused ? "is-focused-row" : undefined}>
      <th
        className="party-col"
        scope="row"
        tabIndex={-1}
        ref={registerRowHeader}
      >
        <ShortLabel name={party.name} shortName={party.short_name} />
      </th>
      {items.map((item) => {
        const cell = cellMap.get(`${party.id}:${item.id}`);
        const tag = cell?.position_tag ?? missingCellLabel(item.id);
        const selected = active?.partyId === party.id && active.itemId === item.id;
        const matched = !selected && activeTag != null && cell?.position_tag === activeTag && active?.itemId === item.id;
        const className = selected ? "compare-cell is-selected" : matched ? "compare-cell is-match" : "compare-cell";
        return (
          <td key={item.id}>
            <button
              ref={(el) => registerCell(item.id, el)}
              type="button"
              className={className}
              aria-pressed={selected}
              onClick={() => onPick({ partyId: party.id, itemId: item.id })}
            >
              {tag === "明記なし" ? <span className="tag-unstated">明記なし</span> : tag}
            </button>
          </td>
        );
      })}
    </tr>
  );
}

function DetailBody({
  party,
  item,
  cell,
  sameTagParties,
  modelLabels,
  formUrl,
  headingRef,
}: {
  party: Party;
  item: CompareItem;
  cell: CompareCell | undefined;
  sameTagParties: Party[];
  modelLabels: ModelLabelMap;
  formUrl: string;
  headingRef: React.RefObject<HTMLDivElement | null>;
}) {
  const tag = cell?.position_tag;
  const sources = cell?.sources ?? [];
  const repeated = new Set<string>();
  const counts = new Map<string, number>();
  for (const source of sources) counts.set(source.url, (counts.get(source.url) ?? 0) + 1);
  for (const [url, count] of counts) {
    if (count > 1) repeated.add(url);
  }
  return (
    <>
      <div className="compare-detail-target" ref={headingRef} tabIndex={-1}>
        <p className="party-heading">{party.name}</p>
        <p>{item.name}</p>
      </div>
      {cell ? (
        <>
          <p>
            区分: {tag === "明記なし" ? <span className="tag-unstated">明記なし</span> : tag}
          </p>
          <p>{cell.summary}</p>
          <h3>根拠</h3>
          {sources.length === 0 ? (
            <p>根拠のリンクはありません。</p>
          ) : (
            <ul className="sources">
              {sources.map((source, index) => (
                <li key={`${source.url}-${index}`}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title || source.url}
                  </a>
                  <p className="source-meta">
                    <span className="keep-term">発行者: {source.publisher}</span>{" "}
                    <span className="keep-term">{source.source_type}</span>{" "}
                    <span className="keep-term">日付: {formatDate(source.published_at)}</span>
                  </p>
                  {repeated.has(source.url) ? (
                    <p className="source-excerpt">抜粋: {source.excerpt?.trim() ? source.excerpt : "抜粋の記載なし"}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <h3>表示中で同じ区分の党</h3>
          <p className="compare-all-tags-link">
            <Link href={`/items/${item.id}?order=tag`}>全党の区分を見る</Link>
          </p>
          {sameTagParties.length === 0 ? (
            <p>該当なし</p>
          ) : (
            <p>
              {sameTagParties.map((entry, index) => (
                <span key={entry.id}>
                  {index > 0 ? "、" : null}
                  <ShortLabel name={entry.name} shortName={entry.short_name} />
                </span>
              ))}
            </p>
          )}
        </>
      ) : (
        <p>区分: {missingCellLabel(item.id)}</p>
      )}
      <p>
        <Link href={`/items/${item.id}`}>この項目のページ</Link>
      </p>
      <p>
        <Link href={`/parties/${party.id}`}>この党のページ</Link>
      </p>
      {formUrl ? (
        <p>
          <a href={formUrl} target="_blank" rel="noopener noreferrer">
            この記述の誤りを報告
          </a>
        </p>
      ) : null}
      {cell ? (
        <VerificationLine
          status={cell.status}
          verifier={cell.verifier}
          researcher={cell.researcher}
          checkedAt={cell.checked_at}
          modelLabels={modelLabels}
        />
      ) : (
        <p className="verify-line">確認：{missingVerificationLabel(item.id)}</p>
      )}
    </>
  );
}
