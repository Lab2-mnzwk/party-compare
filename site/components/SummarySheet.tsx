"use client";

import { CellDetail } from "@/components/CellDetail";
import { OrderAwareLink } from "@/components/OrderAwareLink";
import { ShortLabel } from "@/components/ShortLabel";
import type { Cell } from "@/lib/data";
import type { ModelLabelMap } from "@/lib/labels";

export type SummaryRow = {
  id: string;
  anchor: string;
  name: string;
  shortName: string;
  preferFullName?: boolean;
  tag: string;
  summary: string;
  cell?: Cell;
  linkHref: string;
  linkText?: string;
  formerName?: string;
  categoryNote?: string;
  verifyFallback?: string;
};

type Props = {
  column: string;
  rows: SummaryRow[];
  open: Record<string, boolean>;
  onToggle: (id: string) => void;
  modelLabels: ModelLabelMap;
  hideHead?: boolean;
  columnControls?: React.ReactNode;
  tagControls?: React.ReactNode;
  summaryControls?: React.ReactNode;
  desktopLabel?: string;
  phoneLabel?: string;
};

function RowTitle({ row }: { row: SummaryRow }) {
  if (row.preferFullName || row.shortName === row.name) return row.name;
  return <ShortLabel name={row.name} shortName={row.shortName} />;
}

export function SummarySheet({
  column,
  rows,
  open,
  onToggle,
  modelLabels,
  hideHead = false,
  columnControls,
  tagControls,
  summaryControls,
}: Props) {
  return (
    <div className="sheet" role="table">
      {hideHead ? null : (
        <div className="sheet-head" role="row">
          <span className="sheet-head-cell" role="columnheader">
            <span>{column}</span>
            {columnControls ? <span className="sheet-head-actions">{columnControls}</span> : null}
          </span>
          <span className="sheet-head-cell" role="columnheader">
            <span>区分</span>
            {tagControls ? <span className="sheet-head-actions">{tagControls}</span> : null}
          </span>
          <span className="sheet-head-cell" role="columnheader">
            <span>要約</span>
            {summaryControls ? <span className="sheet-head-actions">{summaryControls}</span> : null}
          </span>
          <span role="columnheader" />
        </div>
      )}
      {rows.map((row) => {
        const isOpen = Boolean(open[row.id]);
        const glyph = isOpen ? "▾" : "▸";
        const detailId = `${row.anchor}-detail`;
        return (
          <div key={row.id} id={row.anchor} className={isOpen ? "sheet-entry is-open" : "sheet-entry"}>
            <div
              className="sheet-row"
              role="row"
              onClick={() => onToggle(row.id)}
            >
              <span className="sheet-title" role="cell">
                <RowTitle row={row} />
              </span>
              <span className="sheet-tag" role="cell">
                <span className={row.tag === "明記なし" ? "sheet-tag-badge tag-unstated" : "sheet-tag-badge"}>
                  {row.tag}
                </span>
              </span>
              <span className="sheet-summary" role="cell">
                {row.summary}
              </span>
              <span className="sheet-arrow" role="cell">
                <button
                  type="button"
                  className="sheet-toggle"
                  aria-expanded={isOpen}
                  aria-controls={detailId}
                  aria-label={`${row.name}の根拠を${isOpen ? "閉じる" : "開く"}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggle(row.id);
                  }}
                >
                  <span aria-hidden="true">{glyph}</span>
                </button>
              </span>
            </div>
            {isOpen ? (
              <div id={detailId} className="sheet-detail">
                <p>
                  {row.linkText ? (
                    <OrderAwareLink href={row.linkHref}>{row.linkText}</OrderAwareLink>
                  ) : (
                    <OrderAwareLink href={row.linkHref}>
                      <ShortLabel name={row.name} shortName={row.shortName} />
                      のページ
                    </OrderAwareLink>
                  )}
                </p>
                {row.formerName ? <p>旧称: {row.formerName}</p> : null}
                {row.categoryNote ? <p>掲載: {row.categoryNote}</p> : null}
                {row.cell ? (
                  <CellDetail cell={row.cell} modelLabels={modelLabels} omitSummary />
                ) : (
                  <>
                    <p>{row.tag}</p>
                    {row.verifyFallback ? <p className="verify-line">確認：{row.verifyFallback}</p> : null}
                  </>
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
