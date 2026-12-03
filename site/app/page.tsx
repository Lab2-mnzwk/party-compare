import Link from "next/link";
import { OrderAwareLink } from "@/components/OrderAwareLink";
import { groupItems, loadItemsFile, loadPartiesFile } from "@/lib/data";
import { formatDate } from "@/lib/labels";

export default function HomePage() {
  const itemsFile = loadItemsFile();
  const partiesFile = loadPartiesFile();
  const groups = groupItems(itemsFile.items);

  return (
    <>
      <h1>政党比較</h1>
      <p className="lead">政治とお金の流れ、安全保障・原発・憲法などへの立場を、根拠つきで並べる。</p>

      <section>
        <h2>項目の一覧</h2>
        {groups.map((group) => (
          <section key={group.category}>
            <h3>{group.category}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <OrderAwareLink href={`/items/${item.id}`}>
                    <abbr title={item.name}>{item.short_name}</abbr>
                  </OrderAwareLink>
                  {item.id === "D03" ? "（準備中）" : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section id="purpose">
        <h2>目的</h2>
        <p>
          「どの政党を選べばいいか」迷っている人が、各党を同じ項目で見比べ、自分で判断するための材料を提供する。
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
          <li>作成者は個人で、自費で運営しています。広告や寄付は受けていません。</li>
          <li>上記に変化があれば、このサイトで開示する。</li>
        </ul>
      </section>

      <section id="as-of">
        <h2>データの時点</h2>
        <p>
          比較項目の時点は{formatDate(itemsFile.as_of)}、政党一覧の時点は{formatDate(partiesFile.as_of)}。
        </p>
      </section>

      <p>
        <Link href="/about">このサイトについて</Link>
      </p>
    </>
  );
}
