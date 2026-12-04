"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { OriginalPageLinks } from "@/components/OriginalPageLinks";
import { PartyControls, usePartyQuery } from "@/components/PartyControls";
import { orderQuery } from "@/lib/partyQuery";
import { ShortLabel } from "@/components/ShortLabel";
import type { Party } from "@/lib/data";
import type { OriginalPage } from "@/lib/figures";
import {
  INCOME_CATEGORIES,
  categoryShareText,
  grantAside,
  incomeAriaLabel,
  incomeTotal,
  okuText,
  yenText,
  type IncomeValues,
} from "@/lib/money";
import { orderParties, type OrderMode } from "@/lib/order";

const MAIN_CATEGORY = "国政政党";

export type IncomeRecord = {
  values: IncomeValues | null;
  pages: Record<string, OriginalPage[]>;
  reason: string;
};

export type DonationRecord = {
  positionTag: string;
  hqAmount: number | null;
  hqPages: OriginalPage[];
  hqInKind: boolean;
  orgName: string | null;
  orgAmount: number | null;
  orgPages: OriginalPage[];
  missing: boolean;
};

export function MoneyView({
  parties,
  readings,
  income,
  donations,
  shugiinAsOf,
  sangiinAsOf,
}: {
  parties: Party[];
  readings: Record<string, string>;
  income: Record<string, IncomeRecord>;
  donations: Record<string, DonationRecord>;
  shugiinAsOf: string;
  sangiinAsOf: string;
}) {
  const mainIds = useMemo(
    () => parties.filter((party) => party.category === MAIN_CATEGORY).map((party) => party.id),
    [parties],
  );
  const { query: partyQuery, commit, chooseOrder } = usePartyQuery({
    knownIds: mainIds,
    allowTag: false,
    defaultIncludeReference: true,
    enableFilter: true,
  });
  const orderMode: OrderMode =
    partyQuery.order === "random" && partyQuery.seed == null
      ? "yomi"
      : partyQuery.order === "tag"
        ? "yomi"
        : partyQuery.order;
  const query = orderQuery(orderMode, partyQuery.seed);
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const sorted = orderParties(parties, readings, orderMode, partyQuery.seed ?? 0);
  const yomiSorted = orderParties(parties, readings, "yomi", 0);
  const hidden = new Set(partyQuery.hiddenIds);
  const visibleMain = sorted.main.filter((party) => !hidden.has(party.id));
  const visibleReference = partyQuery.includeReference ? sorted.reference : [];
  const ordered = [...visibleMain, ...visibleReference];
  const withIncome = ordered.filter((party) => income[party.id]?.values);
  const withoutIncome = ordered.filter((party) => !income[party.id]?.values);
  const filtered = partyQuery.hiddenIds.length > 0 || !partyQuery.includeReference;

  function toggleParty(partyId: string) {
    const next = new Set(partyQuery.hiddenIds);
    if (next.has(partyId)) next.delete(partyId);
    else next.add(partyId);
    commit({ ...partyQuery, hiddenIds: mainIds.filter((id) => next.has(id)) });
  }

  function resetFilters() {
    commit({ ...partyQuery, hiddenIds: [], includeReference: true });
  }

  const filterProps = {
    parties: yomiSorted.main,
    hiddenIds: partyQuery.hiddenIds,
    onToggle: toggleParty,
    onSelectAll: () => commit({ ...partyQuery, hiddenIds: [] }),
    onClearAll: () => commit({ ...partyQuery, hiddenIds: mainIds }),
    includeReference: partyQuery.includeReference,
    defaultIncludeReference: true,
    onToggleReference: () => commit({ ...partyQuery, includeReference: !partyQuery.includeReference }),
  };

  const filterBanner = filtered ? (
    <p className="filter-status" role="status">
      <span>
        絞り込み中：{ordered.length}件表示（全{parties.length}党中）
      </span>
      <button type="button" onClick={resetFilters}>
        絞り込みを解除
      </button>
    </p>
  ) : null;

  return (
    <div className="money-page">
      <h1>政治資金</h1>
      <p>
        令和7年分の政治資金収支報告書（総務大臣届出分）をもとに、党本部と党の政治資金団体の収入・寄附の一部をまとめています。都道府県の選挙管理委員会に届け出る政党支部や、議員個人の政治団体の分は含みません（政治資金の全体像を網羅するものではありません）。
      </p>

      <section id="income">
        <h2>1. 本部の収入の内訳</h2>
        <div className="money-income-head">
          <div className="order-buttons" role="group" aria-label="本部の収入の表示形式">
            <button type="button" aria-pressed={viewMode === "chart"} onClick={() => setViewMode("chart")}>
              グラフ
            </button>
            <button type="button" aria-pressed={viewMode === "table"} onClick={() => setViewMode("table")}>
              数値表
            </button>
          </div>
          {viewMode === "chart" ? (
            <ul className="money-legend">
              {INCOME_CATEGORIES.map((category) => (
                <li key={category.key}>
                  <span className="money-swatch" style={{ background: category.color }} aria-hidden="true" />
                  {category.key}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <PartyControls
          order={partyQuery.order}
          onOrder={(next) => {
            if (next !== "tag") chooseOrder(next);
          }}
          shugiinAsOf={shugiinAsOf}
          sangiinAsOf={sangiinAsOf}
          filter={filterProps}
        >
          {({ mobileBar, headerActions, popover }) =>
            viewMode === "chart" ? (
          <>
            <p>数値は、政党交付金の割合と収入の合計です。</p>
            {mobileBar}
            {popover}
            {filterBanner}
            <div className="money-chart-head">
              <div className="money-party-head">
                <span>党</span>
                {headerActions}
              </div>
              <div>収入の内訳</div>
              <div>数値</div>
            </div>
            {withIncome.length === 0 ? <p>表示する党がありません。</p> : null}
            {withIncome.map((party) => {
              const values = income[party.id].values;
              if (!values) return null;
              const total = incomeTotal(values);
              return (
                <div className="money-row" key={party.id}>
                  <div className="money-party">
                    <ShortLabel name={party.name} shortName={party.short_name} />
                  </div>
                  <div className="money-bar" role="img" aria-label={incomeAriaLabel(party.name, party.id, values)}>
                    {INCOME_CATEGORIES.map((category) => {
                      const amount = values[category.key];
                      if (amount <= 0) return null;
                      return (
                        <span
                          key={category.key}
                          style={{ width: `${(amount / total) * 100}%`, background: category.color }}
                          title={`${category.key} ${categoryShareText(party.id, category.key, values)}`}
                        />
                      );
                    })}
                  </div>
                  <div className="money-aside">
                    <span>{`交付金 ${grantAside(party.id, values)}（計 ${okuText(total)}）`}</span>
                  </div>
                </div>
              );
            })}
          </>
            ) : (
          <>
            <p className="money-caption">本部の収入の内訳です（金額の単位は円）。</p>
            {mobileBar}
            {popover}
            {filterBanner}
            <div className="money-scroll">
              <table className="money-table">
                <thead>
                  <tr>
                    <th className="party-col" scope="col">
                      <span className="money-party-head">
                        <span>党</span>
                        {headerActions}
                      </span>
                    </th>
                    {INCOME_CATEGORIES.map((category) => (
                      <th key={category.key} scope="col">
                        {category.key}
                      </th>
                    ))}
                    <th scope="col">合計</th>
                  </tr>
                </thead>
                <tbody>
                  {withIncome.map((party) => {
                    const values = income[party.id].values;
                    if (!values) return null;
                    const total = incomeTotal(values);
                    return (
                      <tr key={party.id}>
                        <th className="party-col" scope="row">
                          <ShortLabel name={party.name} shortName={party.short_name} />
                        </th>
                        {INCOME_CATEGORIES.map((category) => (
                          <td key={category.key} className="money-pair">
                            <span>
                              {yenText(values[category.key])}
                              <OriginalPageLinks pages={income[party.id].pages[category.key]} />
                            </span>
                            <span className="money-share">{categoryShareText(party.id, category.key, values)}</span>
                          </td>
                        ))}
                        <td className="num">{yenText(total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p>四捨五入のため、割合の合計が100％にならない場合があります。</p>
          </>
            )
          }
        </PartyControls>

        {withoutIncome.length > 0 ? (
          <>
            <h3>記録なし</h3>
            <ul>
              {withoutIncome.map((party) => (
                <li key={party.id}>
                  <ShortLabel name={party.name} shortName={party.short_name} />：{income[party.id]?.reason || "記録なし"}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <p>
          「その他」は、本年の収入額から政党交付金、企業団体献金、党費、機関紙等事業収入、個人寄付を差し引いた額です。政治団体からの寄附（自由民主党では、党の政治資金団体からの寄附）などを含みます。
        </p>
        <p>割合は、6区分の合計を100％として、小数点以下1桁に四捨五入しています。</p>
      </section>

      <section id="donations">
        <h2>2. 企業・団体献金：主張と記録</h2>
        <p className="money-caption">企業・団体献金の主張と、本部および党の政治資金団体が受けた額です（政党支部が受けた分は除きます）。</p>
        <PartyControls
          order={partyQuery.order}
          onOrder={(next) => {
            if (next !== "tag") chooseOrder(next);
          }}
          shugiinAsOf={shugiinAsOf}
          sangiinAsOf={sangiinAsOf}
          filter={filterProps}
        >
          {({ mobileBar, headerActions, popover }) => (
            <>
              {mobileBar}
              {popover}
              {filterBanner}
        <div className="money-scroll">
          <table className="money-table">
            <thead>
              <tr>
                <th className="party-col" scope="col">
                  <span className="money-party-head">
                    <span>党</span>
                    {headerActions}
                  </span>
                </th>
                <th scope="col">
                  <Link href={`/items/M01${query}`}>主張</Link>
                  <a className="note-mark" href="#money-note-1">
                    注1
                  </a>
                </th>
                <th scope="col">
                  本部が直接受けた額
                  <a className="note-mark" href="#money-note-2">
                    注2
                  </a>
                </th>
                <th scope="col">
                  党の政治資金団体が受けた額
                  <a className="note-mark" href="#money-note-2">
                    注2
                  </a>
                </th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((party) => {
                const row = donations[party.id];
                const tag = row?.positionTag || "記録なし";
                return (
                  <tr key={party.id}>
                    <th className="party-col" scope="row">
                      <Link href={`/parties/${party.id}${query}`}>
                        <ShortLabel name={party.name} shortName={party.short_name} />
                      </Link>
                    </th>
                    <td className={tag === "明記なし" ? "tag-unstated" : undefined}>{tag}</td>
                    <td className="num">
                      {row && row.hqAmount != null ? (
                        <>
                          {yenText(row.hqAmount)}
                          {row.hqInKind ? (
                            <a className="note-mark" href="#money-note-3">
                              注3
                            </a>
                          ) : null}
                          <OriginalPageLinks pages={row.hqPages} />
                        </>
                      ) : (
                        "記録なし"
                      )}
                    </td>
                    <td>
                      {row?.missing ? (
                        "記録なし"
                      ) : row?.orgName ? (
                        <>
                          <span className="num">
                            {row.orgAmount != null ? yenText(row.orgAmount) : "記録なし"}
                            <OriginalPageLinks pages={row.orgPages} />
                          </span>
                          <br />
                          {row.orgName}
                        </>
                      ) : (
                        "団体なし"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
            </>
          )}
        </PartyControls>
        <p id="money-note-1">
          注1　「禁止」は、法律で企業・団体献金を禁じることへの立場です。今の法律のもとで寄附を受けることは、違法ではありません。
        </p>
        <p id="money-note-2">
          注2　政党支部が受けた寄附は含みません。企業・団体献金の多くは政党支部が受けているため、0円は、企業・団体献金がないという意味ではありません。
        </p>
        <p id="money-note-3">注3　金銭以外の寄附（無償提供など）の評価額を含みます。</p>
      </section>
    </div>
  );
}
