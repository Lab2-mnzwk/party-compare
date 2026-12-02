import Link from "next/link";
import { groupItems, loadItemsFile, loadPartiesFile } from "@/lib/data";
import { formatDate } from "@/lib/labels";

export default function HomePage() {
  const itemsFile = loadItemsFile();
  const partiesFile = loadPartiesFile();
  const groups = groupItems(itemsFile.items);
  const shugiin = partiesFile.diet_sources.shugiin;
  const sangiin = partiesFile.diet_sources.sangiin;

  return (
    <>
      <h1>政党比較</h1>
      <p className="lead">政治とお金の流れ、安全保障・原発・憲法などへの立場を、根拠つきで並べる。</p>

      <section id="purpose">
        <h2>目的</h2>
        <p>
          自民党以外を含め「どの政党を選べばいいか」迷っている人が、各党を同じ項目で見比べ、自分で判断するための材料を提供する。
        </p>
        <ul>
          <li>特定の政党を推さない。全党を同じ項目・同じ基準で扱う。</li>
          <li>すべての記述に根拠リンクを付ける。根拠のない記述は載せない。</li>
          <li>完全網羅は目指さない。確認できたものから載せ、見つからないものは「明記なし」とする。</li>
          <li>各党の主張（公約・政策）と、実態（公的データ）を分けて示す。両者の違いが見えることを重視する。</li>
        </ul>
      </section>

      <section id="disclosure">
        <h2>作成者の立場の開示</h2>
        <ul>
          <li>作成者は特定の政党の党員ではない。</li>
          <li>特定の政党・候補者・政治団体から報酬や依頼を受けていない。</li>
          <li>上記に変化があれば、このサイトで開示する。</li>
        </ul>
      </section>

      <section id="as-of">
        <h2>データの時点</h2>
        <p>
          比較項目の時点は{formatDate(itemsFile.as_of)}、政党一覧の時点は{formatDate(partiesFile.as_of)}。
        </p>
        <p>
          衆議院の会派人数は
          <a href={shugiin.url}>{formatDate(shugiin.as_of)}の衆議院の公表資料</a>
          、参議院の会派人数は
          <a href={sangiin.url}>{formatDate(sangiin.as_of)}の参議院の公表資料</a>
          による。
        </p>
        <p>
          本表は、2026年12月時点で衆参いずれかに議席を持ち、政党要件を満たす政党。参考欄は、議席はあるが政党要件を満たさない団体と、清算手続き中の団体。
        </p>
      </section>

      <section>
        <h2>項目の一覧</h2>
        {groups.map((group) => (
          <section key={group.category}>
            <h3>{group.category}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link href={`/items/${item.id}`}>{item.name}</Link>
                  {item.id === "D03" ? "（準備中）" : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <p>
        <Link href="/about">このサイトについて</Link>
      </p>
    </>
  );
}
