import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CellDetail } from "@/components/CellDetail";
import { OpenAll } from "@/components/OpenAll";
import { OrderAwareLink } from "@/components/OrderAwareLink";
import {
  groupItems,
  loadCells,
  loadItemsFile,
  loadModelLabels,
  loadPartiesFile,
  reportFormUrl,
  type Cell,
} from "@/lib/data";
import { formatDate, verificationLabel } from "@/lib/labels";

type Props = { params: Promise<{ id: string }> };

const MAIN_CATEGORY = "国政政党";

export function generateStaticParams() {
  return loadPartiesFile().parties.map((party) => ({ id: party.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const party = loadPartiesFile().parties.find((entry) => entry.id === id);
  if (!party) return { title: "党" };
  const description = `${party.name}の各項目での立場と根拠。`;
  return {
    title: party.name,
    description,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    openGraph: {
      title: `${party.name}｜政党比較`,
      description,
    },
  };
}

function cellFor(itemId: string, partyId: string): Cell | undefined {
  return loadCells(itemId)?.find((cell) => cell.party === partyId);
}

export default async function PartyPage({ params }: Props) {
  const { id } = await params;
  const partiesFile = loadPartiesFile();
  const party = partiesFile.parties.find((entry) => entry.id === id);
  if (!party) notFound();

  const groups = groupItems(loadItemsFile().items);
  const modelLabels = loadModelLabels();
  const formUrl = reportFormUrl();
  const shugiin = partiesFile.diet_sources.shugiin;
  const sangiin = partiesFile.diet_sources.sangiin;

  return (
    <>
      <h1>
        {party.name}（<abbr title={party.name}>{party.short_name}</abbr>）
      </h1>
      {party.category !== MAIN_CATEGORY ? <p>参考欄の団体です。{party.category}。</p> : null}
      <p>
        衆院 {party.seats.shugiin} 議席（{formatDate(shugiin.as_of)}の公表資料）、参院 {party.seats.sangiin} 議席（
        {formatDate(sangiin.as_of)}の公表資料）。
      </p>

      <OpenAll selector="details.item-row" />

      {groups.map((group) => (
        <section key={group.category}>
          <h2>{group.category}</h2>
          {group.items.map((item) => {
            const cell = cellFor(item.id, party.id);
            const tag = cell?.position_tag ?? "記録がない";
            const mark = cell ? verificationLabel(cell.status, cell.verifier) : "記録がない";
            return (
              <details key={item.id} className="item-row">
                <summary>
                  <span className="party-heading">
                    <abbr title={item.name}>{item.short_name}</abbr>
                  </span>
                  <span>
                    区分: <span className={tag === "明記なし" ? "tag-unstated" : undefined}>{tag}</span>
                  </span>
                  <span>確認: {mark}</span>
                </summary>
                <div>
                  <p>
                    <OrderAwareLink href={`/items/${item.id}`}>この項目の14党の比較</OrderAwareLink>
                  </p>
                  {cell ? (
                    <CellDetail cell={cell} modelLabels={modelLabels} />
                  ) : (
                    <p>この項目の記録がありません。</p>
                  )}
                </div>
              </details>
            );
          })}
        </section>
      ))}

      {formUrl ? (
        <p>
          <a href={formUrl}>誤りの報告・項目の追加の提案</a>
        </p>
      ) : null}
    </>
  );
}
