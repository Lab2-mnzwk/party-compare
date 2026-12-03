import { CellDetail } from "@/components/CellDetail";
import { OrderAwareLink } from "@/components/OrderAwareLink";
import { ShortLabel } from "@/components/ShortLabel";
import { VerificationMark } from "@/components/VerificationMark";
import type { Cell, Party } from "@/lib/data";
import { verificationLabel, type ModelLabelRule } from "@/lib/labels";

export function PartyBlock({
  party,
  cell,
  showCategory,
  modelLabels,
}: {
  party: Party;
  cell: Cell | undefined;
  showCategory: boolean;
  modelLabels: ModelLabelRule[];
}) {
  const tag = cell?.position_tag ?? "記録なし";
  const mark = cell ? verificationLabel(cell.status, cell.verifier) : "記録なし";
  return (
    <details id={`party-${party.id}`} className="party party-detail">
      <summary>
        <span className="party-heading">{party.name}</span>
        <span className="keep-term">
          区分: <span className={tag === "明記なし" ? "tag-unstated" : undefined}>{tag}</span>
        </span>
        <span className="keep-term">
          確認: <VerificationMark label={mark} />
        </span>
      </summary>
      <div>
        <p>
          <OrderAwareLink href={`/parties/${party.id}`}>
            <ShortLabel name={party.name} shortName={party.short_name} />
            のページ
          </OrderAwareLink>
        </p>
        {party.former_name ? <p>旧称: {party.former_name}</p> : null}
        {showCategory ? <p>掲載: {party.category}</p> : null}
        {cell ? <CellDetail cell={cell} modelLabels={modelLabels} /> : <p>記録なし</p>}
      </div>
    </details>
  );
}
