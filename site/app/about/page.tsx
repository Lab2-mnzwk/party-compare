import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { loadCells, loadItemsFile, loadModelLabels, loadPartiesFile, loadPartyReadings, reportFormUrl } from "@/lib/data";
import { formatDate, verificationLabel } from "@/lib/labels";
import { orderParties } from "@/lib/order";
import "./about.css";

export const metadata: Metadata = pageMetadata(
  "/about",
  "このサイトについて",
  "データの集め方と検証の手順、確認の限界、項目の選び方、作成者の立場、アクセス解析について説明します。",
);

const STAGE_ORDER = ["AIが調査", "AIが照合", "作成者が確認", "確認中"] as const;

function stageCounts(items: { id: string }[]) {
  const counts = new Map<string, number>(STAGE_ORDER.map((stage) => [stage, 0]));
  for (const item of items) {
    for (const cell of loadCells(item.id) ?? []) {
      const stage = verificationLabel(cell.status, cell.verifier);
      if (counts.has(stage)) counts.set(stage, (counts.get(stage) ?? 0) + 1);
    }
  }
  return STAGE_ORDER.map((stage) => ({ stage, count: counts.get(stage) ?? 0 }));
}

export default function AboutPage() {
  const formUrl = reportFormUrl();
  const partiesFile = loadPartiesFile();
  const items = loadItemsFile().items;
  const stages = stageCounts(items);
  const totalCells = stages.reduce((sum, entry) => sum + entry.count, 0);
  const usedModels = Object.values(loadModelLabels());
  const ordered = orderParties(partiesFile.parties, loadPartyReadings(), "yomi", 0);
  const parties = [...ordered.main, ...ordered.reference];
  const shugiin = partiesFile.diet_sources.shugiin;
  const sangiin = partiesFile.diet_sources.sangiin;

  return (
    <>
      <h1>このサイトについて</h1>

      <p>
        各政党の理念、組織、政治とお金に関する立場や記録を、共通の項目で整理して公開している個人サイトです。
      </p>
      <p>優劣や特定の評価軸による政党の位置づけ、立場による色分けなどはしない方針です。</p>

      <nav className="about-toc" aria-label="目次">
        <ul>
          <li>
            <a href="#coverage">掲載の範囲</a>
          </li>
          <li>
            <a href="#sources">集め方と検証</a>
          </li>
          <li>
            <a href="#limits">確認の限界</a>
          </li>
          <li>
            <a href="#disclosure">作成者の立場</a>
          </li>
          <li>
            <a href="#abbreviations">略称と正式名称</a>
          </li>
        </ul>
      </nav>

      <section id="coverage">
        <h2>掲載の範囲</h2>
        <p>
          本表には、{formatDate(partiesFile.as_of)}時点で衆参いずれかに議席を持ち、政党要件を満たす政党を掲載します。参考欄には、議席はあるものの政党要件を満たさない団体と、清算手続き中の団体を掲載します。
        </p>
        <p>
          衆議院の会派人数は
          <a href={shugiin.url} target="_blank" rel="noopener noreferrer">
            {formatDate(shugiin.as_of)}の衆議院の公表資料
          </a>
          、参議院の会派人数は
          <a href={sangiin.url} target="_blank" rel="noopener noreferrer">
            {formatDate(sangiin.as_of)}の参議院の公表資料
          </a>
          に基づきます。
        </p>
      </section>

      <section>
        <h2>党の並び順</h2>
        <p>
          項目ページ、比較表、政治資金のページでは、五十音順、議席数順、ランダムの三つから選べます。トップの政党一覧も、同じ三つです。参考欄の党は、どの並びでも最後にまとめます。「区分ごと」は項目ページだけです。
        </p>
        <ul>
          <li>五十音順では、略称の読みの五十音順に並べます。最初はこの順で表示します。</li>
          <li>
            議席数順では、衆参の議席数の合計が多い順に並べます。同数のときは衆院の議席数が多い順、それも同じときは略称の読みの五十音順に並べます。衆院は
            {formatDate(shugiin.as_of)}、参院は{formatDate(sangiin.as_of)}の公表資料に基づきます。
          </li>
          <li>ランダムを選ぶと、党の並びをランダムに表示します。同じURLを開けば、同じ順で表示されます。</li>
          <li>「区分ごと」は項目ページだけで選べます。区分の列から区分の見出しでまとめられ、区分の中の並びは選んだ並び順に従います。参考欄は最後にまとめます。</li>
        </ul>
      </section>

      <section id="sources">
        <h2>データの集め方と検証の手順</h2>
        <p>
          各党の公式サイト、公式note、機関紙の公式掲載、官公庁の公表資料、国会会議録を根拠にします。報道記事、Wikipedia、まとめサイト、選挙情報サイトは根拠にしません。新しい一次資料を優先し、根拠が見つからない場合は推測で埋めません。AIの出力をそのまま載せず、すべての記述に根拠を付けています。
        </p>
        <h3 id="source-types">根拠の種類（主張と記録）</h3>
        <ul>
          <li>「主張」は、綱領・公約・公式サイト・党則など、党自身が掲げている方針や立場を根拠にしています。</li>
          <li>「記録」は、政治資金収支報告書など、官公庁の公表資料に基づく数値や公表記録を根拠にしています。</li>
        </ul>
        <h3>調査</h3>
        <p>AIモデル（主に OpenAI の GPT や xAI の Grok）が、党の公式資料や公的データなどの一次資料を調べて記入します。</p>
        <h3>照合</h3>
        <p>
          調査したモデルとは別の会社のモデル（Anthropic の Claude や Google の Gemini など）が、根拠を開いて、区分と要約が根拠に合っているかを確かめます。
        </p>
        <h3>数値</h3>
        <p>政治資金の数値は、既存の値を見ない状態で別のモデルが元の報告書から拾い直します。食い違いは原本の画像を目で確かめて直します。</p>
        <h3>作成者の確認</h3>
        <p>
          判断を伴うマス（区分を付け替えたものなど）は作成者が根拠を確かめます。全項目を党ごとに横に並べて、書き方に党による偏りがないかを読みます。
        </p>
        <h3>モデルの使い分け</h3>
        <p>
          作業の性質に応じて、モデルを使い分けています。一次資料を探して記入する調査には、処理の速いモデルを主に使いました。根拠との照合と数値の拾い直しには、調査とは別の会社のモデルを使いました。区分の決め方など判断の難しい検討は、より性能の高いモデルと作成者が行いました。進行管理には Claude Opus 5.5（Anthropic）を、内容や画面のレビューには Claude Opus 5.5（Anthropic）と Gemini 4 Neon（Google）を主に使っています。
        </p>
        <p>使ったモデル：</p>
        <ul>
          {usedModels.map((model) => (
            <li key={model}>{model}</li>
          ))}
        </ul>
        <h3 id="verification">確認段階の印</h3>
        <ul>
          <li>「AIが調査」は、調査の記録があり、別の会社のモデルによる照合がまだない段階です。</li>
          <li>「AIが照合」は、調査とは別の会社のモデルが根拠と照合した段階です。</li>
          <li>「作成者が確認」は、作成者が根拠を確かめた段階です。</li>
          <li>「確認中」は、判断を保留している段階です。</li>
        </ul>
        <p>確認段階は上記の文字で示し、色分けはしません。調査と照合に使ったモデル名と確認日は、根拠を開いた末尾に1行で表示します。</p>
        <div className="table-scroll">
          <table>
            <caption>確認段階ごとのマスの数</caption>
            <thead>
              <tr>
                <th scope="col">確認段階</th>
                <th scope="col">マスの数</th>
              </tr>
            </thead>
            <tbody>
              {stages.map((stage) => (
                <tr key={stage.stage}>
                  <td>{stage.stage}</td>
                  <td className="num">{stage.count}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">合計</th>
                <td className="num">{totalCells}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section id="limits">
        <h2>確認の限界</h2>
        <p>AIの読み違いが残ることがあります。根拠のページと照合し、作成者が確認したマスもあります。すべてのマスを人が読み終えたわけではありません。</p>
        <p>
          「明記なし」は、確認した資料に該当する記述が見当たらなかったという意味です。その党に立場や事実がない、と断定するものではありません。
        </p>
        <p>業界別の献金は、集計方法を公開後に決めるため「準備中」としています。</p>
      </section>

      <section>
        <h2>項目の選び方</h2>
        <p>
          政治とお金の構造を重点に、あわせて安全保障、原発、憲法などの項目を作成者が選びました。
        </p>
        <p>
          経済政策と社会保障は現時点では扱いません。各党の主張は、税率、給付額、対象、実施時期といった具体策の組み合わせで示されることが多く、選挙ごとに内容も変わります。区分に分けて並べると、その違いを取りこぼしやすくなります。需要があり必要になれば、同じ調査・検証の手順で加えます。
        </p>
        <p>区分の並びは整理のための順で、優劣や評価を表すものではありません。</p>
        {formUrl ? <p>追加の提案は報告フォームで受け付けています。</p> : null}
      </section>

      <section>
        <h2>更新の時期</h2>
        <p>
          今後の更新の時期や頻度は未定です。個人が可能な範囲で取り組んでいるため、内容の更新や誤りの修正についても、対応できる範囲での反映に限られます。
        </p>
        <p>内容を訂正した場合は、訂正日と内容をその党の注記と、このページの更新履歴に記録します。</p>
      </section>

      <section id="analytics">
        <h2>アクセス解析</h2>
        <p>
          このサイトでは、閲覧数を数えるために Vercel Web Analytics を使っています。Cookie は使わず、閲覧したページや参照元などを集計し、個人を特定できる情報は収集しません。このサイトは、集計したデータを広告に使いません。
        </p>
      </section>

      <section id="disclosure">
        <h2>作成者の立場の開示</h2>
        <p>作成者は個人で、自費で運営しています。広告や寄付は受けていません。</p>
        <p>
          <Link href="/#disclosure">トップページの「作成者の立場」</Link>
        </p>
      </section>

      <section id="abbreviations">
        <h2>略称と正式名称</h2>
        <p>
          見出しには正式名称を使います。一覧など狭い場所には略称を使い、PCでマウスを重ねると正式名称が表示されます。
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
                    <span className="keep-term">{party.short_name}</span>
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
                    <span className="keep-term">{item.short_name}</span>
                  </td>
                  <td>{item.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>更新履歴</h2>
        <ul>
          <li>2026年12月2日　初めて公開しました。項目ごとのページに、14党の立場と根拠を縦に並べました。</li>
          <li>2026年12月4日　第2版を公開。検索エンジンへの掲載とアクセス解析を始める。</li>
        </ul>
      </section>
    </>
  );
}
