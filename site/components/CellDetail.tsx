import { FiguresView } from "@/components/FiguresView";
import { LinkedText } from "@/components/LinkedText";
import type { Cell, Source } from "@/lib/data";
import { hasDisplayableFigures } from "@/lib/figures";
import { VerificationLine } from "@/components/VerificationLine";
import { formatDate, type ModelLabelMap } from "@/lib/labels";

function repeatedUrls(sources: Source[]): Set<string> {
  const counts = new Map<string, number>();
  for (const source of sources) counts.set(source.url, (counts.get(source.url) ?? 0) + 1);
  const repeated = new Set<string>();
  for (const [url, count] of counts) {
    if (count > 1) repeated.add(url);
  }
  return repeated;
}

export function CellDetail({
  cell,
  modelLabels,
  omitSummary = false,
}: {
  cell: Cell;
  modelLabels: ModelLabelMap;
  omitSummary?: boolean;
}) {
  const sources = cell.sources ?? [];
  const notes = (cell.notes ?? "").trim();
  const showFigures = hasDisplayableFigures(cell.figures);
  const repeated = repeatedUrls(sources);
  return (
    <>
      {omitSummary ? null : <p>{cell.summary}</p>}
      {showFigures && cell.figures ? (
        <FiguresView figures={cell.figures} sources={sources} positionTag={cell.position_tag} itemId={cell.item} />
      ) : null}
      <h4>根拠</h4>
      {sources.length === 0 ? (
        <p>根拠のリンクはありません。</p>
      ) : (
        <ul className="sources">
          {sources.map((source, index) => (
            <li key={`${source.url}-${index}`}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.title || source.url}
              </a>
              <p className="source-meta">
                {source.source_type}　発行者: {source.publisher}　日付: {formatDate(source.published_at)}
              </p>
              {repeated.has(source.url) ? (
                <p className="source-excerpt">抜粋: {source.excerpt?.trim() ? source.excerpt : "抜粋の記載なし"}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {notes ? (
        <>
          <h4>注記</h4>
          <p className="notes">
            <LinkedText text={notes} />
          </p>
        </>
      ) : null}
      <VerificationLine
        status={cell.status}
        verifier={cell.verifier}
        researcher={cell.researcher}
        checkedAt={cell.checked_at}
        modelLabels={modelLabels}
      />
    </>
  );
}
