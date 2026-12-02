import { formatAmount } from "@/lib/labels";
import type { Donor, Figures } from "@/lib/data";

type Row = { label: string; amount: number; note?: string };

function MoneyTable({
  caption,
  rows,
  unit,
  labelHeading,
}: {
  caption: string;
  rows: Row[];
  unit: string;
  labelHeading: string;
}) {
  if (rows.length === 0) {
    return (
      <p>
        {caption}: 該当なし（単位: {unit}）
      </p>
    );
  }
  const showNote = rows.some((row) => row.note && row.note.trim() !== "");
  return (
    <div className="table-scroll">
      <table>
        <caption>
          {caption}（単位: {unit}）
        </caption>
        <thead>
          <tr>
            <th scope="col">{labelHeading}</th>
            <th scope="col">金額</th>
            {showNote ? <th scope="col">注記</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.label}-${index}`}>
              <th scope="row">{row.label}</th>
              <td className="num">{formatAmount(row.amount, unit)}</td>
              {showNote ? <td>{row.note?.trim() ? row.note : ""}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function valueRows(values: Record<string, number> | undefined): Row[] {
  if (!values) return [];
  return Object.entries(values).map(([label, amount]) => ({ label, amount }));
}

function donorRows(donors: Donor[] | undefined): Row[] {
  if (!donors) return [];
  return donors.map((donor) => ({
    label: donor.name,
    amount: donor.amount,
    note: donor.notes,
  }));
}

export function FiguresView({
  figures,
  positionTag,
}: {
  figures: Figures | null | undefined;
  positionTag: string;
}) {
  if (!figures) {
    return <p>数値の記録はありません。</p>;
  }

  const unit = figures.unit ?? "";
  const values = figures.values ?? {};
  const valueEntries = Object.entries(values);
  const allZero = valueEntries.length > 0 && valueEntries.every(([, amount]) => amount === 0);
  const showAsNotReceived = positionTag === "不受給" && (valueEntries.length === 0 || allZero);
  const org = figures.political_funding_organization;
  const hasGrant = Object.prototype.hasOwnProperty.call(figures, "grant_amount");

  return (
    <div className="figures">
      <h4>数値</h4>
      {typeof figures.year === "number" ? <p>年次: {figures.year}年</p> : null}
      {figures.basis ? <p>集計の基準: {figures.basis}</p> : null}
      {unit ? <p>単位: {unit}</p> : null}

      {hasGrant ? (
        <p>
          交付額:{" "}
          {typeof figures.grant_amount === "number"
            ? formatAmount(figures.grant_amount, unit)
            : "記録なし"}
        </p>
      ) : null}

      {showAsNotReceived ? <p>支出: 不受給</p> : null}

      {!showAsNotReceived && valueEntries.length > 0 ? (
        <MoneyTable
          caption="内訳"
          labelHeading="項目"
          rows={valueRows(values)}
          unit={unit}
        />
      ) : null}

      {!showAsNotReceived && valueEntries.length === 0 ? <p>内訳: 数値の記録はありません。</p> : null}

      {figures.main_donors
        ? Object.entries(figures.main_donors).map(([group, donors]) => (
            <MoneyTable
              key={group}
              caption={`主な寄附元（${group}）`}
              labelHeading="寄附元"
              rows={donorRows(donors)}
              unit={unit}
            />
          ))
        : null}

      {org ? (
        <div>
          <h4>党の政治資金団体</h4>
          <p>{org.name && org.name !== "" ? org.name : "記録なし"}</p>
          {org.name === "なし" ? null : (
            <>
              {org.values ? (
                <MoneyTable
                  caption="政治資金団体の寄附"
                  labelHeading="項目"
                  rows={valueRows(org.values)}
                  unit={unit}
                />
              ) : null}
              {org.main_corporate_donors ? (
                <MoneyTable
                  caption="政治資金団体への法人その他の団体からの寄附の上位"
                  labelHeading="寄附元"
                  rows={donorRows(org.main_corporate_donors)}
                  unit={unit}
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
