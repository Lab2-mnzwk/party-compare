import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyItems } from "@/components/PartyItems";
import {
  groupItems,
  loadCells,
  loadItemsFile,
  loadModelLabels,
  loadPartiesFile,
  reportFormUrl,
  type Cell,
} from "@/lib/data";
import { formatDate, missingCellLabel, missingVerificationLabel } from "@/lib/labels";
import "./party.css";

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

  const modelLabels = loadModelLabels();
  const formUrl = reportFormUrl();
  const shugiin = partiesFile.diet_sources.shugiin;
  const sangiin = partiesFile.diet_sources.sangiin;

  const groups = groupItems(loadItemsFile().items).map((group) => ({
    category: group.category,
    rows: group.items.map((item) => {
      const cell = cellFor(item.id, party.id);
      return {
        id: item.id,
        anchor: `item-${item.id}`,
        name: item.name,
        shortName: item.short_name,
        tag: cell?.position_tag ?? missingCellLabel(item.id),
        summary: cell?.summary ?? "",
        cell,
        linkHref: `/items/${item.id}`,
        linkText: "この項目の比較を見る",
        verifyFallback: cell ? undefined : missingVerificationLabel(item.id),
      };
    }),
  }));

  return (
    <div className="wide-page">
      <p>
        <Link href="/?entry=parties">政党の一覧へ</Link>
      </p>
      <p>
        <Link href={`/compare?focus=${party.id}`}>この党を比較表で見る</Link>
      </p>
      <h1>
        {party.short_name === party.name ? (
          party.name
        ) : (
          <>
            {party.name}（<span className="keep-term">{party.short_name}</span>）
          </>
        )}
      </h1>
      {party.category !== MAIN_CATEGORY ? (
        <p>
          <Link href="/about#coverage">参考欄</Link>
          の団体です。{party.category}。
        </p>
      ) : null}
      <p>
        衆院 {party.seats.shugiin} 議席（{formatDate(shugiin.as_of)}の公表資料）、参院 {party.seats.sangiin} 議席（
        {formatDate(sangiin.as_of)}の公表資料）です。
      </p>

      <nav className="party-toc" aria-label="分野への目次">
        {groups.map((group, index) => (
          <a key={group.category} href={`#cat-${index}`}>
            {group.category}
          </a>
        ))}
      </nav>

      <PartyItems groups={groups} modelLabels={modelLabels} />

      {formUrl ? (
        <p>
          <a href={formUrl} target="_blank" rel="noopener noreferrer">
            この党の記述の誤りを報告
          </a>
        </p>
      ) : null}
      <p className="unstated-note">
        「明記なし」は、確認した資料に該当する記述が見当たらなかったという意味です。
      </p>
    </div>
  );
}
