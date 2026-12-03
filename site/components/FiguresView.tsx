import { formatAmount, formatShare } from "@/lib/labels";
import type { Donor, Figures, Source } from "@/lib/data";
import { originalPages, organizationValueKey } from "@/lib/figures";
import { OriginalPageLinks } from "@/components/OriginalPageLinks";

type Row = { label: string; amount: number; refKey: string; note?: string };

function MoneyTable({
  caption,
  rows,
  unit,
  labelHeading,
  shareTotal,
  figures,
  sources,
}: {
  caption: string;
  rows: Row[];
  unit: string;
  labelHeading: string;
  shareTotal?: number;
  figures: Figures;
  sources: Source[];
}) {
  if (rows.length === 0) {
    return (
      <p>
        {caption}: 該当なし（単位: {unit}）
      </p>
    );
  }
  const showNote = rows.some((row) => row.note && row.note.trim() !== "");
  const showShare = typeof shareTotal === "number";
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
            {showShare ? <th scope="col">割合</th> : null}
            {showNote ? <th scope="col">注記</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.label}-${index}`}>
              <th scope="row">{row.label}</th>
              <td className="num">
                {formatAmount(row.amount, unit)}
                <OriginalPageLinks pages={originalPages(figures, sources, row.refKey)} />
              </td>
              {typeof shareTotal === "number" ? (
                <td className="num">{formatShare(row.amount, shareTotal)}</td>
              ) : null}
              {showNote ? <td>{row.note?.trim() ? row.note : ""}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
      {showShare ? <p className="figures-meta">割合は、上の区分の合計を100％として計算しています。</p> : null}
    </div>
  );
}

function valueRows(
  values: Record<string, number> | undefined,
  refKey: (label: string) => string = (label) => label,
): Row[] {
  if (!values) return [];
  return Object.entries(values).map(([label, amount]) => ({ label, amount, refKey: refKey(label) }));
}

function donorRows(donors: Donor[] | undefined, refPrefix: string): Row[] {
  if (!donors) return [];
  return donors.map((donor) => ({
    label: donor.name,
    amount: donor.amount,
    refKey: `${refPrefix}.${donor.name}`,
    note: donor.notes,
  }));
}

export function FiguresView({
  figures,
  sources,
  positionTag,
  itemId,
}: {
  figures: Figures;
  sources: Source[];
  positionTag: string;
  itemId: string;
}) {
  const unit = figures.unit ?? "";
  const values = figures.values ?? {};
  const valueEntries = Object.entries(values);
  const allZero = valueEntries.length > 0 && valueEntries.every(([, amount]) => amount === 0);
  const showAsNotReceived = positionTag === "不受給" && (valueEntries.length === 0 || allZero);
  const org = figures.political_funding_organization;
  const shareTotal =
    itemId === "D01" ? valueEntries.reduce((sum, [, amount]) => sum + amount, 0) : undefined;

  const metaParts: string[] = [];
  if (typeof figures.year === "number") metaParts.push(`年次: ${figures.year}年`);
  if (figures.basis) metaParts.push(`集計の基準: ${figures.basis}`);
  if (unit) metaParts.push(`単位: ${unit}`);

  return (
    <div className="figures">
      <h4>数値</h4>
      {metaParts.length > 0 ? <p className="figures-meta">{metaParts.join(" ／ ")}</p> : null}

      {showAsNotReceived ? (
        <>
          <p>交付額: 不受給</p>
          <p>支出: 不受給</p>
        </>
      ) : typeof figures.grant_amount === "number" ? (
        <p>
          交付額: {formatAmount(figures.grant_amount, unit)}
          <OriginalPageLinks pages={originalPages(figures, sources, "grant_amount")} />
        </p>
      ) : null}

      {!showAsNotReceived && valueEntries.length > 0 ? (
        <MoneyTable
          caption="内訳"
          labelHeading="項目"
          rows={valueRows(values)}
          unit={unit}
          shareTotal={shareTotal}
          figures={figures}
          sources={sources}
        />
      ) : null}

      {figures.main_donors
        ? Object.entries(figures.main_donors).map(([group, donors]) => (
            <MoneyTable
              key={group}
              caption={`主な寄附元（${group}）`}
              labelHeading="寄附元"
              rows={donorRows(donors, `main_donors.${group}`)}
              unit={unit}
              figures={figures}
              sources={sources}
            />
          ))
        : null}

      {org ? (
        <div>
          <h4>党の政治資金団体</h4>
          {org.name ? <p>{org.name}</p> : null}
          {org.name === "なし" ? null : (
            <>
              {org.values ? (
                <MoneyTable
                  caption="政治資金団体の寄附"
                  labelHeading="項目"
                  rows={valueRows(org.values, organizationValueKey)}
                  unit={unit}
                  figures={figures}
                  sources={sources}
                />
              ) : null}
              {org.main_corporate_donors ? (
                <MoneyTable
                  caption="政治資金団体への法人その他の団体からの寄附の上位"
                  labelHeading="寄附元"
                  rows={donorRows(org.main_corporate_donors, "political_funding_organization.main_corporate_donors")}
                  unit={unit}
                  figures={figures}
                  sources={sources}
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
