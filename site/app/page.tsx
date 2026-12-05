import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { HomeEntries } from "@/components/HomeEntries";
import { groupItems, loadItemsFile, loadPartiesFile, loadPartyReadings } from "@/lib/data";
import "./home.css";

const description =
  "政治とお金、安全保障・原発・憲法などへの立場を、根拠とした資料へのリンクとともに一覧にしています。";

export const metadata: Metadata = pageMetadata("/", "政党比較", description);

export default function HomePage() {
  const itemsFile = loadItemsFile();
  const partiesFile = loadPartiesFile();
  const groups = groupItems(itemsFile.items);

  return (
    <>
      <h1>政党比較</h1>
      <p className="lead">{description}</p>
      <p className="home-as-of">2026年12月時点で公表されている資料・データをもとに整理しています。</p>

      <div className="home-compare-bar">
        <Link className="home-compare-btn" href="/compare">
          比較表をつくる
        </Link>
        <span className="home-compare-desc">複数の項目や政党を選んで表にまとめられます。</span>
      </div>

      <HomeEntries
        groups={groups}
        parties={partiesFile.parties}
        readings={loadPartyReadings()}
        shugiinAsOf={partiesFile.diet_sources.shugiin.as_of}
        sangiinAsOf={partiesFile.diet_sources.sangiin.as_of}
      />

      <section id="disclosure">
        <h2>作成者の立場</h2>
        <p>
          作成者は特定の政党の党員ではなく、特定の政党・候補者・政治団体から報酬や依頼を受けていません。個人の自費で運営し、広告や寄付は受けていません。変化があれば、このサイトで開示します。
        </p>
      </section>

      <section id="as-of">
        <h2>掲載している情報について</h2>
        <p>
          2026年12月1日〜2日にかけて、その時点で公表されていた各党の公式資料や公的データをもとに整理しています。出典と確かめ方は
          <Link href="/about">このサイトについて</Link>
          にまとめています。
        </p>
      </section>
    </>
  );
}
