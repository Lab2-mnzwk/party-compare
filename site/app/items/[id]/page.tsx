import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderAwareLink } from "@/components/OrderAwareLink";
import { PartyComparison } from "@/components/PartyComparison";
import { loadCells, loadItemNotes, loadItemsFile, loadModelLabels, loadPartiesFile, loadPartyReadings, reportFormUrl } from "@/lib/data";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return loadItemsFile().items.map((item) => ({ id: item.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = loadItemsFile().items.find((entry) => entry.id === id);
  if (!item) return { title: "項目" };
  const description = item.id === "D03" ? `${item.description}（準備中）` : item.description;
  return {
    title: item.name,
    description,
    openGraph: {
      title: `${item.name}｜政党比較`,
      description,
    },
  };
}

export default async function ItemPage({ params }: Props) {
  const { id } = await params;
  const item = loadItemsFile().items.find((entry) => entry.id === id);
  if (!item) notFound();

  if (item.id === "D03") {
    return (
      <>
        <p>
          <OrderAwareLink href="/">項目の一覧へ</OrderAwareLink>
        </p>
        <p>
          <Link href={`/compare?items=${item.id}`}>この項目を比較表で見る</Link>
        </p>
        <h1>{item.name}</h1>
        <p>何を比べるか: {item.description}</p>
        <p className="preparing">準備中</p>
        {reportFormUrl() ? (
          <p>
            <a href={reportFormUrl()}>この項目の誤りを報告</a>
          </p>
        ) : null}
      </>
    );
  }

  const partiesFile = loadPartiesFile();
  const cells = loadCells(item.id) ?? [];
  const note = (loadItemNotes()[item.id] ?? "").trim();
  const formUrl = reportFormUrl();

  return (
    <>
      <p>
        <OrderAwareLink href="/">項目の一覧へ</OrderAwareLink>
      </p>
      <p>
        <Link href={`/compare?items=${item.id}`}>この項目を比較表で見る</Link>
      </p>
      {item.id === "D01" || item.id === "D02b" ? (
        <p>
          <Link href={item.id === "D01" ? "/money#income" : "/money#donations"}>この項目を「お金の流れ」で見る</Link>
        </p>
      ) : null}
      <h1>{item.name}</h1>
      <p>何を比べるか: {item.description}</p>
      <p>根拠の種類: {item.source_type}</p>

      <section>
        <h2>区分の選択肢</h2>
        <ul>
          {item.position_tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </section>

      {note ? (
        <aside>
          <h2>この項目の注記</h2>
          <p>{note}</p>
        </aside>
      ) : null}

      <PartyComparison
        parties={partiesFile.parties}
        readings={loadPartyReadings()}
        cells={cells}
        positionTags={item.position_tags}
        modelLabels={loadModelLabels()}
        shugiinAsOf={partiesFile.diet_sources.shugiin.as_of}
        sangiinAsOf={partiesFile.diet_sources.sangiin.as_of}
      />

      {formUrl ? (
        <p>
          <a href={formUrl}>この項目の誤りを報告</a>
        </p>
      ) : null}
    </>
  );
}
