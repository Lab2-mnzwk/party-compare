import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkedText } from "@/components/LinkedText";
import { OrderAwareLink } from "@/components/OrderAwareLink";
import { PartyComparison } from "@/components/PartyComparison";
import { ShortLabel } from "@/components/ShortLabel";
import { loadCells, loadItemNotes, loadItemsFile, loadModelLabels, loadPartiesFile, loadPartyReadings, reportFormUrl, type Item } from "@/lib/data";
import { formatDate } from "@/lib/labels";
import "./item.css";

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

function SiteNotice({ asOf }: { asOf: string }) {
  return (
    <p className="item-notice">
      個人が運営し、政党の公式資料や公的データにもとづいて作成しています。データは{formatDate(asOf)}時点です。
      <Link href="/about">このサイトについて</Link>
    </p>
  );
}

function SourceTypeText({ text }: { text: string }) {
  const parts = text.split(/(主張|実態)/);
  return (
    <>
      {parts.map((part, index) =>
        part === "主張" || part === "実態" ? (
          <Link key={`${part}-${index}`} href="/about#sources">
            {part}
          </Link>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

function ItemPager({ item }: { item: Item }) {
  const same = loadItemsFile().items.filter((entry) => entry.category === item.category);
  const index = same.findIndex((entry) => entry.id === item.id);
  const prev = index > 0 ? same[index - 1] : null;
  const next = index >= 0 && index < same.length - 1 ? same[index + 1] : null;
  if (!prev && !next) return null;
  return (
    <nav className="item-pager" aria-label="同じ分野の項目">
      {prev ? (
        <p>
          <OrderAwareLink href={`/items/${prev.id}`}>
            前の項目: <ShortLabel name={prev.name} shortName={prev.short_name} />
          </OrderAwareLink>
        </p>
      ) : null}
      {next ? (
        <p>
          <OrderAwareLink href={`/items/${next.id}`}>
            次の項目: <ShortLabel name={next.name} shortName={next.short_name} />
          </OrderAwareLink>
        </p>
      ) : null}
    </nav>
  );
}

export default async function ItemPage({ params }: Props) {
  const { id } = await params;
  const itemsFile = loadItemsFile();
  const item = itemsFile.items.find((entry) => entry.id === id);
  if (!item) notFound();
  const formUrl = reportFormUrl();
  const report = formUrl ? (
    <p>
      <a href={formUrl}>この項目の誤りを報告</a>
    </p>
  ) : null;

  if (item.id === "D03") {
    return (
      <div className="wide-page">
        <nav className="item-top-nav" aria-label="ページ上部リンク">
          <OrderAwareLink href="/">項目の一覧へ</OrderAwareLink>
          <Link href={`/compare?items=${item.id}`}>この項目を比較表で見る</Link>
        </nav>
        <h1>{item.name}</h1>
        <SiteNotice asOf={itemsFile.as_of} />
        <p className="item-meta">何を比べるか: {item.description}</p>
        <p className="preparing">準備中</p>
        <ItemPager item={item} />
        {report}
      </div>
    );
  }

  const partiesFile = loadPartiesFile();
  const cells = loadCells(item.id) ?? [];
  const note = (loadItemNotes()[item.id] ?? "").trim();

  return (
    <div className="wide-page">
      <nav className="item-top-nav" aria-label="ページ上部リンク">
        <OrderAwareLink href="/">項目の一覧へ</OrderAwareLink>
        <Link href={`/compare?items=${item.id}`}>この項目を比較表で見る</Link>
        {item.id === "D01" || item.id === "D02b" ? (
          <Link href={item.id === "D01" ? "/money#income" : "/money#donations"}>この項目を「お金の流れ」で見る</Link>
        ) : null}
      </nav>
      <h1>{item.name}</h1>
      <SiteNotice asOf={itemsFile.as_of} />
      <p className="item-meta">何を比べるか: {item.description}</p>
      <p className="item-meta">
        根拠の種類: <SourceTypeText text={item.source_type} />
      </p>

      {note ? (
        <details className="item-note-box">
          <summary>この項目の注記（集計の範囲・見方）</summary>
          <p className="notes">
            <LinkedText text={note} />
          </p>
        </details>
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

      <ItemPager item={item} />
      {report}
    </div>
  );
}
