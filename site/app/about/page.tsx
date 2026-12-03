import type { Metadata } from "next";
import Link from "next/link";
import { loadItemsFile, loadPartiesFile, loadPartyReadings, reportFormUrl } from "@/lib/data";
import { formatDate } from "@/lib/labels";
import { orderParties } from "@/lib/order";

export const metadata: Metadata = {
  title: "このサイトについて",
  description: "データの集め方と検証の手順、確認の限界、項目の選び方、更新の時期、作成者の立場の開示。",
  openGraph: {
    title: "このサイトについて｜政党比較",
    description: "データの集め方と検証の手順、確認の限界、項目の選び方、更新の時期、作成者の立場の開示。",
  },
};

export default function AboutPage() {
  const formUrl = reportFormUrl();
  const partiesFile = loadPartiesFile();
  const items = loadItemsFile().items;
  const ordered = orderParties(partiesFile.parties, loadPartyReadings(), "yomi", 0);
  const parties = [...ordered.main, ...ordered.reference];
  const shugiin = partiesFile.diet_sources.shugiin;
  const sangiin = partiesFile.diet_sources.sangiin;

  return (
    <>
      <h1>このサイトについて</h1>

      <section>
        <h2>このサイトの目的</h2>
        <p>
          投票先を選ぶ前に、政党ごとの基盤的な違いを見比べるためのサイトです。理念、組織、政治とお金への立場と実態を、各党で共通の項目に沿って示します。
        </p>
        <p>左右などの評価的な軸で政党を位置づけたり、立場を色分けしたりしません。</p>
      </section>

      <section>
        <h2>掲載の範囲</h2>
        <p>
          本表は、{formatDate(partiesFile.as_of)}時点で衆参いずれかに議席を持ち、政党要件を満たす政党。参考欄は、議席はあるが政党要件を満たさない団体と、清算手続き中の団体。
        </p>
        <p>
          衆議院の会派人数は
          <a href={shugiin.url}>{formatDate(shugiin.as_of)}の衆議院の公表資料</a>
          、参議院の会派人数は
          <a href={sangiin.url}>{formatDate(sangiin.as_of)}の参議院の公表資料</a>
          による。
        </p>
      </section>

      <section>
        <h2>党の並び順</h2>
        <p>項目ページでは、次の三つの並びから選べる。参考欄の党は、どの並びでも最後にまとめる。</p>
        <ul>
          <li>五十音順：略称の読みの五十音順。最初の表示はこの順。</li>
          <li>
            議席数順：衆参の議席数の合計の多い順。同数のときは衆院の議席数の多い順、それも同じときは略称の読みの五十音順。衆院は
            {formatDate(shugiin.as_of)}、参院は{formatDate(sangiin.as_of)}の公表資料による。
          </li>
          <li>ランダム：選んだときに並べ替える。並びの種を URL に残すので、同じリンクでは同じ順になる。</li>
        </ul>
      </section>

      <section>
        <h2>略称と正式名称</h2>
        <p>
          見出しは正式名称を使う。一覧など狭い場所は略称を使い、PCでマウスを重ねると正式名称が出る。
        </p>
        <div className="table-scroll">
          <table>
            <caption>党</caption>
            <thead>
              <tr>
                <th>略称</th>
                <th>正式名称</th>
              </tr>
            </thead>
            <tbody>
              {parties.map((party) => (
                <tr key={party.id}>
                  <td>
                    <abbr title={party.name}>{party.short_name}</abbr>
                  </td>
                  <td>{party.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-scroll">
          <table>
            <caption>項目</caption>
            <thead>
              <tr>
                <th>略称</th>
                <th>正式名称</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <abbr title={item.name}>{item.short_name}</abbr>
                  </td>
                  <td>{item.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>データの集め方と検証の手順</h2>
        <p>
          根拠にするのは、各党の公式サイト、公式note、機関紙の公式掲載、官公庁の公表資料、国会会議録である。報道記事、Wikipedia、まとめサイト、選挙情報サイトは根拠にしない。新しい一次資料を優先し、根拠が見つからない場合は推測で埋めない。AIの出力をそのまま載せず、すべての記述に根拠を付けている。
        </p>
        <h3>調査</h3>
        <p>AIモデル（主に OpenAI の GPT や xAI の Grok）が、党の公式資料や公的データなどの一次資料を調べて記入する。</p>
        <h3>照合</h3>
        <p>
          調査したモデルとは別の会社のモデル（Anthropic の Claude や Google の Gemini など）が、根拠を開いて、区分と要約が根拠に合っているかを確かめる。
        </p>
        <h3>数値</h3>
        <p>政治資金の数値は、既存の値を見ない状態で別のモデルが元の報告書から拾い直し、食い違いは原本の画像を目で確かめて直す。</p>
        <h3>作成者の確認</h3>
        <p>
          判断を伴うマス（区分を付け替えたものなど）は作成者が根拠を確かめる。全項目を党ごとに横に並べて、書き方に党による偏りがないかを読む。
        </p>
        <h3>確認段階の印</h3>
        <ul>
          <li>「AIが調査」は、調査の記録があり、別の会社のモデルによる照合がまだない。</li>
          <li>「AIが照合」は、調査とは別の会社のモデルが根拠と照合した。</li>
          <li>「作成者が確認」は、作成者が根拠を確かめた。</li>
          <li>「確認中」は、判断を保留している。</li>
        </ul>
        <p>確認段階は色ではなく、この文字で示す。調査と照合に使ったモデル名と確認日は、党の詳細を開いたときに表示する。</p>
      </section>

      <section>
        <h2>確認の限界</h2>
        <p>AIの読み違いは残りうる。根拠のページと照合し、作成者が確認したマスもあるが、すべてのマスを人が読み終えたわけではない。</p>
        <p>
          「明記なし」は、確認した資料に該当する記述が見当たらなかったという意味である。その党に立場や事実がない、と断定するものではない。
        </p>
        <p>業界別の献金は、集計方法を公開後に決めるため「準備中」としている。</p>
      </section>

      <section>
        <h2>項目の選び方</h2>
        <p>
          政治とお金・利権の構造を重点に、あわせて安全保障、原発、憲法などの項目を作成者が選びました。
        </p>
        <p>
          経済政策と社会保障は現時点では扱いません。各党の主張は、税率、給付額、対象、実施時期といった具体策の組み合わせで示されることが多く、選挙ごとに内容も変わります。区分に分けて並べると、その違いを取りこぼしやすくなります。需要があり必要になれば、同じ調査・検証の手順で加えます。
        </p>
        {formUrl ? <p>追加の提案は報告フォームで受け付ける。</p> : null}
      </section>

      <section>
        <h2>更新の時期</h2>
        <p>収支報告書が公表されたときと、国政選挙の公約が発表されたときに更新する。誤りの報告はその都度直す。</p>
        <p>訂正した場合は、訂正日と内容をその党の注記と、このページの更新履歴に記録する。</p>
      </section>

      <section>
        <h2>作成者の立場の開示</h2>
        <p>作成者は個人で、自費で運営しています。広告や寄付は受けていません。</p>
        <p>
          <Link href="/#disclosure">トップページの「作成者の立場の開示」</Link>
        </p>
      </section>

      {formUrl ? (
        <section>
          <h2>報告フォーム</h2>
          <p>
            <a href={formUrl}>誤りの報告・項目の追加の提案</a>
          </p>
        </section>
      ) : null}

      <section>
        <h2>更新履歴</h2>
        <ul>
          <li>2026年12月2日　初回の公開。項目ごとのページに、14党の立場と根拠を縦に並べた。</li>
        </ul>
      </section>
    </>
  );
}
