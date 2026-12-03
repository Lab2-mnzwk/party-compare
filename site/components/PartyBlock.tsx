import { FiguresView } from "@/components/FiguresView";
import type { Cell, Party } from "@/lib/data";
import { hasDisplayableFigures } from "@/lib/figures";
import { describeModel, formatDate, verificationLabel, type ModelLabelRule } from "@/lib/labels";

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
  const tag = cell?.position_tag ?? "記録がない";
  const mark = cell ? verificationLabel(cell.status, cell.verifier) : "記録がない";
  return (
    <details id={`party-${party.id}`} className="party party-detail">
      <summary>
        <span className="party-heading">{party.name}</span>
        <span>区分: {tag}</span>
        <span>確認: {mark}</span>
      </summary>
      <div>
        {party.former_name ? <p>旧称: {party.former_name}</p> : null}
        {showCategory ? <p>掲載: {party.category}</p> : null}
        {cell ? (
          <PartyBody cell={cell} modelLabels={modelLabels} />
        ) : (
          <p>この項目の記録がありません。</p>
        )}
      </div>
    </details>
  );
}

function PartyBody({ cell, modelLabels }: { cell: Cell; modelLabels: ModelLabelRule[] }) {
  const sources = cell.sources ?? [];
  const notes = (cell.notes ?? "").trim();
  const showFigures = hasDisplayableFigures(cell.figures);
  return (
    <>
      <p>{cell.summary}</p>
      {showFigures && cell.figures ? (
        <FiguresView figures={cell.figures} positionTag={cell.position_tag} itemId={cell.item} />
      ) : null}
      <h4>根拠</h4>
      {sources.length === 0 ? (
        <p>根拠のリンクはありません。</p>
      ) : (
        <ul className="sources">
          {sources.map((source, index) => (
            <li key={`${source.url}-${index}`}>
              <a href={source.url}>{source.title || source.url}</a>
              <p className="source-meta">
                {source.source_type}　発行者: {source.publisher}　日付: {formatDate(source.published_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {notes ? (
        <>
          <h4>注記</h4>
          <p className="notes">{notes}</p>
        </>
      ) : null}
      <p className="models">
        調査: {cell.researcher?.trim() ? describeModel(cell.researcher, modelLabels) : "記録なし"}
        <br />
        照合: {describeModel(cell.verifier, modelLabels)}
        <br />
        確認日: {formatDate(cell.checked_at)}
      </p>
    </>
  );
}
