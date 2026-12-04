"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ShortLabel } from "@/components/ShortLabel";
import type { Party } from "@/lib/data";
import type { OrderMode } from "@/lib/order";
import {
  ORDER_LABELS,
  criterion,
  defaultPartyQuery,
  newSeed,
  orderLabel,
  readPartyQuery,
  writePartyQuery,
  type PartyOrder,
  type PartyQueryOptions,
  type PartyQueryState,
} from "@/lib/partyQuery";

type FilterProps = {
  parties: Party[];
  hiddenIds: string[];
  onToggle: (partyId: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  includeReference: boolean;
  defaultIncludeReference: boolean;
  onToggleReference: () => void;
};

export function usePartyOrder() {
  const options: PartyQueryOptions = {
    knownIds: [],
    allowTag: false,
    defaultIncludeReference: false,
    enableFilter: false,
  };
  const [order, setOrder] = useState<OrderMode>("yomi");
  const [seed, setSeed] = useState<number | null>(null);

  useEffect(() => {
    const apply = () => {
      const current = readPartyQuery(window.location.search, options);
      if (current.order === "random" && current.seed == null) {
        const nextSeed = newSeed();
        setOrder("random");
        setSeed(nextSeed);
        writePartyQuery({ ...current, order: "random", seed: nextSeed }, options);
        return;
      }
      setOrder(current.order === "tag" ? "yomi" : current.order);
      setSeed(current.seed);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, []);

  function choose(next: OrderMode) {
    const base = { hiddenIds: [] as string[], includeReference: false };
    if (next === "random") {
      const nextSeed = newSeed();
      setOrder("random");
      setSeed(nextSeed);
      writePartyQuery({ ...base, order: "random", seed: nextSeed }, options);
      return;
    }
    setOrder(next);
    setSeed(null);
    writePartyQuery({ ...base, order: next, seed: null }, options);
  }

  return { order, seed, choose };
}

export function usePartyQuery(options: PartyQueryOptions) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const [query, setQuery] = useState<PartyQueryState>(() => defaultPartyQuery(options));
  const knownKey = options.knownIds.join("|");

  useEffect(() => {
    const apply = () => {
      const currentOptions = optionsRef.current;
      const params = new URLSearchParams(window.location.search);
      const current = readPartyQuery(window.location.search, currentOptions);
      if ((current.order === "random" && current.seed == null) || params.has("tags")) {
        const next = current.order === "random" && current.seed == null ? { ...current, seed: newSeed() } : current;
        setQuery(next);
        writePartyQuery(next, currentOptions);
        return;
      }
      setQuery(current);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, [knownKey, options.allowTag, options.defaultIncludeReference, options.enableFilter]);

  function commit(next: PartyQueryState) {
    setQuery(next);
    writePartyQuery(next, optionsRef.current);
  }

  function chooseOrder(next: PartyOrder) {
    if (next === "random") {
      commit({ ...query, order: "random", seed: newSeed() });
      return;
    }
    commit({ ...query, order: next, seed: null });
  }

  return { query, commit, chooseOrder };
}

export function PartyOrderFields({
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
          {ORDER_LABELS.filter((option) => option.id !== "tag").map((option) => (
            <button key={option.id} type="button" aria-pressed={order === option.id} onClick={() => onChoose(option.id as OrderMode)}>
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <p>{criterion(order, shugiinAsOf, sangiinAsOf)}</p>
    </>
  );
}

export function PartyControls({
  order,
  onOrder,
  shugiinAsOf,
  sangiinAsOf,
  allowTag = false,
  filter,
  mobileExtra,
  className,
  id,
  children,
}: {
  order: PartyOrder;
  onOrder: (order: PartyOrder) => void;
  shugiinAsOf: string;
  sangiinAsOf: string;
  allowTag?: boolean;
  filter?: FilterProps;
  mobileExtra?: ReactNode;
  className?: string;
  id?: string;
  children: (parts: { mobileBar: ReactNode; headerActions: ReactNode; popover: ReactNode }) => ReactNode;
}) {
  const [popover, setPopover] = useState<"order" | "party" | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRef = useRef(false);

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
    popoverRef.current?.querySelector<HTMLButtonElement>(".order-buttons button")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [popover]);

  const label = orderLabel(order);
  const orderActive = order !== "yomi";
  const partyActive = filter
    ? filter.hiddenIds.length > 0 || filter.includeReference !== filter.defaultIncludeReference
    : false;
  const hidden = new Set(filter?.hiddenIds ?? []);
  const options = ORDER_LABELS.filter((option) => option.id !== "tag" || allowTag);

  function openPopover(kind: "order" | "party", button: HTMLButtonElement) {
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

  function triggers(withExtra: boolean) {
    return (
      <>
        <button
          type="button"
          className={orderActive ? "party-ctrl-btn is-active" : "party-ctrl-btn"}
          aria-expanded={popover === "order"}
          aria-label={`並び順を変更（現在：${label}）`}
          onClick={(event) => openPopover("order", event.currentTarget)}
        >
          ⇅ {label}
        </button>
        {filter ? (
          <button
            type="button"
            className={partyActive ? "party-ctrl-btn is-active" : "party-ctrl-btn"}
            aria-expanded={popover === "party"}
            aria-label={partyActive ? "党を絞り込む（絞り込み中）" : "党を絞り込む"}
            onClick={(event) => openPopover("party", event.currentTarget)}
          >
            ▽ 党
          </button>
        ) : null}
        {withExtra ? mobileExtra : null}
      </>
    );
  }

  const popoverNode =
    popover === "order" ? (
      <div className="party-controls-popover" ref={popoverRef} role="region" aria-label="並び順">
        <div className="party-controls-head">
          <span className="party-controls-title">並び順</span>
          <button type="button" className="party-controls-close" aria-label="並び順を閉じる" onClick={closePopover}>
            ×
          </button>
        </div>
        <div className="order-buttons">
          {options.map((option) => (
            <button key={option.id} type="button" aria-pressed={order === option.id} onClick={() => onOrder(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
        <p className="party-controls-note">{criterion(order, shugiinAsOf, sangiinAsOf)}</p>
      </div>
    ) : popover === "party" && filter ? (
      <div className="party-controls-popover" ref={popoverRef} role="region" aria-label="党の絞り込み">
        <div className="party-controls-head">
          <span className="party-controls-title">党の絞り込み</span>
          <button type="button" className="party-controls-close" aria-label="党の絞り込みを閉じる" onClick={closePopover}>
            ×
          </button>
        </div>
        <div className="order-buttons party-controls-bulk">
          <button type="button" onClick={filter.onSelectAll}>
            すべて選ぶ
          </button>
          <button type="button" onClick={filter.onClearAll}>
            すべて外す
          </button>
        </div>
        <div className="order-buttons">
          {filter.parties.map((party) => (
            <button key={party.id} type="button" aria-pressed={!hidden.has(party.id)} onClick={() => filter.onToggle(party.id)}>
              <ShortLabel name={party.name} shortName={party.short_name} />
            </button>
          ))}
        </div>
        <p className="party-controls-sub">参考欄</p>
        <div className="order-buttons">
          <button type="button" aria-pressed={filter.includeReference} onClick={filter.onToggleReference}>
            参考欄を含める
          </button>
        </div>
      </div>
    ) : null;

  const rootClass = className ? `party-controls ${className}` : "party-controls";
  return (
    <div className={rootClass} id={id}>
      {children({
        mobileBar: (
          <div className="party-ctrl-mobile" role="toolbar" aria-label="党の操作">
            {triggers(true)}
          </div>
        ),
        headerActions: <span className="party-ctrl-desktop">{triggers(false)}</span>,
        popover: popoverNode,
      })}
    </div>
  );
}
