import Link from "next/link";
import { HomeEntries } from "@/components/HomeEntries";
import { groupItems, loadItemsFile, loadPartiesFile, loadPartyReadings, reportFormUrl } from "@/lib/data";
import { formatDate } from "@/lib/labels";
import "./home.css";

export default function HomePage() {
  const itemsFile = loadItemsFile();
  const partiesFile = loadPartiesFile();
  const groups = groupItems(itemsFile.items);
  const formUrl = reportFormUrl();

  return (
    <>
      <h1>政党比較</h1>
      <p className="lead">政治とお金の流れ、安全保障・原発・憲法などへの立場を、根拠つきで並べる。</p>

      <HomeEntries
        groups={groups}
        parties={partiesFile.parties}
        readings={loadPartyReadings()}
        shugiinAsOf={partiesFile.diet_sources.shugiin.as_of}
        sangiinAsOf={partiesFile.diet_sources.sangiin.as_of}
      />

      <section>
        <h2>
          <Link href="/compare">比較表をつくる</Link>
        </h2>
      </section>

      <section id="disclosure">
        <h2>作成者の立場</h2>
        <p>
          作成者は特定の政党の党員ではなく、特定の政党・候補者・政治団体から報酬や依頼を受けていません。個人で自費で運営し、広告や寄付は受けていません。変化があれば、このサイトで開示します。
        </p>
      </section>

      <section id="as-of">
        <h2>データの時点</h2>
        <p>
          比較項目の時点は{formatDate(itemsFile.as_of)}、政党一覧の時点は{formatDate(partiesFile.as_of)}。出典と確かめ方は
          <Link href="/about">このサイトについて</Link>
          にまとめています。
        </p>
      </section>

      {formUrl ? (
        <p>
          <a href={formUrl}>誤りの報告・項目の追加の提案</a>
        </p>
      ) : null}
    </>
  );
}
