import { FiguresView } from "@/components/FiguresView";
import type { Cell, Party } from "@/lib/data";
import { hasDisplayableFigures } from "@/lib/figures";
import { formatDate, verificationLabel, verifierName } from "@/lib/labels";

export function PartyBlock({
  party,
  cell,
  showCategory,
}: {
  party: Party;
  cell: Cell | undefined;
  showCategory: boolean;
}) {
  return (
    <article className="party">
      <h3>{party.name}</h3>
      {party.former_name ? <p>旧称: {party.former_name}</p> : null}
      {showCategory ? <p>掲載: {party.category}</p> : null}
      {cell ? <PartyBody cell={cell} /> : <p>この項目の記録がありません。</p>}
    </article>
  );
}

function PartyBody({ cell }: { cell: Cell }) {
  const sources = cell.sources ?? [];
  const notes = (cell.notes ?? "").trim();
  const showFigures = hasDisplayableFigures(cell.figures);
  return (
    <>
      <p>区分: {cell.position_tag}</p>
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
      <ul className="check">
        <li>確認段階: {verificationLabel(cell.status, cell.verifier)}</li>
        <li>調査: {cell.researcher?.trim() ? cell.researcher : "記録なし"}</li>
        <li>照合: {verifierName(cell.verifier)}</li>
        <li>確認日: {formatDate(cell.checked_at)}</li>
      </ul>
      {notes ? (
        showFigures ? (
          <details>
            <summary>注記</summary>
            <p className="notes">{notes}</p>
          </details>
        ) : (
          <div>
            <h4>注記</h4>
            <p className="notes">{notes}</p>
          </div>
        )
      ) : null}
    </>
  );
}
