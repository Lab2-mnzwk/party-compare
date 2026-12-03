import type { Metadata } from "next";
import Link from "next/link";
import { loadPartiesFile, reportFormUrl } from "@/lib/data";
import { formatDate } from "@/lib/labels";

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
  const shugiin = partiesFile.diet_sources.shugiin;
  const sangiin = partiesFile.diet_sources.sangiin;

  return (
    <>
      <h1>このサイトについて</h1>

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
          <li>五十音順：党名の読みの五十音順。最初の表示はこの順。</li>
          <li>
            議席数順：衆参の議席数の合計の多い順。同数のときは衆院の議席数の多い順、それも同じときは五十音順。衆院は
            {formatDate(shugiin.as_of)}、参院は{formatDate(sangiin.as_of)}の公表資料による。
          </li>
          <li>ランダム：選んだときに並べ替える。並びの種を URL に残すので、同じリンクでは同じ順になる。</li>
        </ul>
      </section>

      <section>
        <h2>データの集め方と検証の手順</h2>
        <p>
          根拠にするのは、各党の公式サイト、公式note、機関紙の公式掲載、官公庁の公表資料、国会会議録である。報道記事、Wikipedia、まとめサイト、選挙情報サイトは根拠にしない。新しい一次資料を優先し、根拠が見つからない場合は推測で埋めない。
        </p>
        <p>
          調査に使ったモデルとは別の会社のモデルが、根拠の資料と記録を照合する。収入の内訳、本部への主な寄附、政党交付金の使い道では、記録済みの数値を見ずに元の報告書から数値を拾い直し、原本を目で見て突き合わせる。
        </p>
        <p>各党の確認段階は、記録の状態と照合の有無から次のように表示する。</p>
        <ul>
          <li>調査済みまたは記述なしで、照合したモデルがない場合は「AIが調査」。</li>
          <li>調査済みまたは記述なしで、照合したモデルがある場合は「別会社のAIが根拠と照合」。</li>
          <li>作成者が確認した場合は「作成者が確認」。</li>
          <li>まだ判断を保留している場合は「確認中」。</li>
        </ul>
        <p>主張と実態の別、確認段階は、色ではなく文字で示している。調査したモデル名、照合したモデル名、確認日も各党の欄に文字で出す。</p>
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
          政治とお金・利権の構造を重点に選び、あわせて安全保障、原発、憲法などを選んだ。経済政策や社会保障などは、現時点では含まない。項目は作成者が選んだ。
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
