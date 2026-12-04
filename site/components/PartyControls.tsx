"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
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
  onReset: () => void;
  includeReference: boolean;
  defaultIncludeReference: boolean;
  referenceCount: number;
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
      const current = readPartyQuery(window.location.search, currentOptions);
      if (current.order === "random" && current.seed == null) {
        const next = { ...current, seed: newSeed() };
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
  filter: FilterProps;
  mobileExtra?: ReactNode;
  className?: string;
  id?: string;
  children: (parts: { mobileBar: ReactNode; trigger: ReactNode; popover: ReactNode }) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  function visibleTrigger() {
    if (triggerRef.current?.getClientRects().length) return triggerRef.current;
    return Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>(".party-ctrl-trigger") ?? [])
      .find((button) => button.getClientRects().length > 0);
  }

  function closePopover() {
    setOpen(false);
    requestAnimationFrame(() => visibleTrigger()?.focus());
  }

  useLayoutEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const panel = popoverRef.current;
    if (!root || !panel) return;

    // Keep the panel outside the horizontally scrolling table and below its trigger.
    function position() {
      const trigger = visibleTrigger();
      if (root && panel && trigger) {
        const offset = trigger.getBoundingClientRect().bottom - root.getBoundingClientRect().top;
        panel.style.top = `${offset + 6}px`;
      }
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(root);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      closePopover();
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (popoverRef.current?.contains(target) || visibleTrigger()?.contains(target)) return;
      setOpen(false);
    }

    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointerDown);
    popoverRef.current?.querySelector<HTMLButtonElement>(".order-buttons [aria-pressed='true']")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const label = orderLabel(order);
  const filtered = filter.hiddenIds.length > 0 || filter.includeReference !== filter.defaultIncludeReference;
  const hidden = new Set(filter.hiddenIds);
  const total = filter.parties.length + (filter.includeReference || filter.defaultIncludeReference ? filter.referenceCount : 0);
  const shown = filter.parties.length - hidden.size + (filter.includeReference ? filter.referenceCount : 0);
  const filterLabel = shown < total ? `${shown}/${total}党` : "参考欄あり";
  const summary = filtered ? filterLabel : order === "yomi" ? "" : label;
  const trigger = (
    <button
      type="button"
      className="party-ctrl-trigger"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      aria-label={`党の並び順と絞り込み、${label}${filtered ? `、${filterLabel}` : ""}`}
      onClick={(event) => {
        triggerRef.current = event.currentTarget;
        if (open) closePopover();
        else setOpen(true);
      }}
    >
      <span>党</span>
      <span className="party-ctrl-chevron" aria-hidden="true" />
      {summary ? <span className="party-ctrl-summary">{summary}</span> : null}
    </button>
  );

  const popover = open ? (
    <div id={panelId} className="party-controls-popover" ref={popoverRef} role="region" aria-label="党の表示">
      <div className="party-controls-head">
        <span className="party-controls-title">党の表示</span>
        <button type="button" className="party-controls-close" aria-label="党の表示を閉じる" onClick={closePopover}>
          ×
        </button>
      </div>
      <fieldset className="order-switch">
        <legend>並び順</legend>
        <div className="order-buttons">
          {ORDER_LABELS.filter((option) => option.id !== "tag").map((option) => (
            <button key={option.id} type="button" aria-pressed={order === option.id} onClick={() => onOrder(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
        <p className="party-controls-note">{criterion(order, shugiinAsOf, sangiinAsOf)}</p>
      </fieldset>
      <fieldset className="order-switch party-controls-filter">
        <legend>表示する党</legend>
        <div className="order-buttons party-controls-bulk">
          <button type="button" onClick={filter.onSelectAll}>
            すべて選ぶ
          </button>
          <button type="button" onClick={filter.onClearAll}>
            すべて外す
          </button>
          {filtered ? (
            <button
              type="button"
              onClick={() => {
                filter.onReset();
                closePopover();
              }}
            >
              絞り込みを解除
            </button>
          ) : null}
        </div>
        <div className="order-buttons">
          {filter.parties.map((party) => (
            <button key={party.id} type="button" aria-pressed={!hidden.has(party.id)} onClick={() => filter.onToggle(party.id)}>
              <ShortLabel name={party.name} shortName={party.short_name} />
            </button>
          ))}
        </div>
        <div className="order-buttons party-controls-reference">
          <button type="button" aria-pressed={filter.includeReference} onClick={filter.onToggleReference}>
            参考欄を含める
          </button>
        </div>
      </fieldset>
    </div>
  ) : null;

  const rootClass = className ? `party-controls ${className}` : "party-controls";
  return (
    <div className={rootClass} id={id} ref={rootRef}>
      {children({
        mobileBar: (
          <div className="party-ctrl-mobile" role="group" aria-label="党の操作">
            {trigger}
            {mobileExtra}
          </div>
        ),
        trigger,
        popover,
      })}
    </div>
  );
}
