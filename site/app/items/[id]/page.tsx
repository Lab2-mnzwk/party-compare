import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyBlock } from "@/components/PartyBlock";
import { loadCells, loadItemNotes, loadItemsFile, loadPartiesFile, reportFormUrl, splitParties, type Cell } from "@/lib/data";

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
          <Link href="/">項目の一覧へ</Link>
        </p>
        <h1>{item.name}</h1>
        <p>何を比べるか: {item.description}</p>
        <p className="preparing">準備中</p>
      </>
    );
  }

  const partiesFile = loadPartiesFile();
  const { main, reference } = splitParties(partiesFile.parties);
  const cells = loadCells(item.id);
  const byParty = new Map<string, Cell>();
  for (const cell of cells ?? []) {
    if (!byParty.has(cell.party)) byParty.set(cell.party, cell);
  }
  const note = (loadItemNotes()[item.id] ?? "").trim();
  const formUrl = reportFormUrl();

  return (
    <>
      <p>
        <Link href="/">項目の一覧へ</Link>
      </p>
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

      <section>
        <h2>本表</h2>
        {main.map((party) => (
          <PartyBlock key={party.id} party={party} cell={byParty.get(party.id)} showCategory={false} />
        ))}
      </section>

      <section>
        <h2>参考欄</h2>
        <p>議席はあるが政党要件を満たさない団体と、清算手続き中の団体。</p>
        {reference.map((party) => (
          <PartyBlock key={party.id} party={party} cell={byParty.get(party.id)} showCategory />
        ))}
      </section>

      {formUrl ? (
        <>
          <p>この項目の記述に誤りや根拠の不足があれば、報告フォームからお知らせください。</p>
          <p>
            <a href={formUrl}>誤りの報告・項目の追加の提案</a>
          </p>
        </>
      ) : null}
    </>
  );
}
