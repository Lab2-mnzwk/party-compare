"use client";

import { useState } from "react";
import { SummarySheet, type SummaryRow } from "@/components/SummarySheet";
import type { ModelLabelMap } from "@/lib/labels";

type Group = {
  category: string;
  rows: SummaryRow[];
};

export function PartyItems({ groups, modelLabels }: { groups: Group[]; modelLabels: ModelLabelMap }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const ids = groups.flatMap((group) => group.rows.map((row) => row.id));

  function toggle(id: string) {
    setOpen((current) => ({ ...current, [id]: !current[id] }));
  }

  function summaryControls() {
    return (
      <>
        <button type="button" className="party-ctrl-btn" onClick={() => setOpen(Object.fromEntries(ids.map((id) => [id, true])))}>
          すべて開く
        </button>
        <button type="button" className="party-ctrl-btn" onClick={() => setOpen({})}>
          すべて閉じる
        </button>
      </>
    );
  }

  return (
    <>
      <p className="open-all">{summaryControls()}</p>
      {groups.map((group, index) => (
        <section key={group.category} id={`cat-${index}`} className="party-category">
          <h2>{group.category}</h2>
          <SummarySheet
            column="項目"
            rows={group.rows}
            open={open}
            onToggle={toggle}
            modelLabels={modelLabels}
            summaryControls={summaryControls()}
          />
        </section>
      ))}
    </>
  );
}
