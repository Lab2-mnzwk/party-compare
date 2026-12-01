# Phase 1 調査依頼プロンプト集（Cursor / Grok 等向け）

> 前提：`.cursor/rules/party-compare.mdc` と `scripts/validate_cells.ps1` が有効になっているため、基本ルール・検証手順はリポジトリ側で固定されています。下のテンプレートを目的別にコピーして使ってください。

---

## 1. 【最初に1回推奨】一次資料URL一覧（`data/source_index.json`）の作成

各党の公式サイトを何度も探す重複トークンを省くため、最初に1回だけ実行します。

```text
@DESIGN.md @data/parties.json @data/phase0-summary.md

目的：Phase 1 の調査を効率化し重複検索を防ぐため、全14党の一次資料URL集 `data/source_index.json` を作成してください。

作業内容：
1. `data/parties.json` の全14党について、各党公式サイト（`official_urls` 起点）から以下の一次資料URLを実アクセスして確認する：
   - platform（綱領・理念・結党宣言）
   - rules（党則・規約・入党案内）
   - policy（最新の国政選挙公約・政策集・基本政策）
   - political_funds（政治改革・企業団体献金・パーティー等に関する公式見解ページ）
2. 実際に開けて内容を確認できたURLのみを `data/source_index.json` に記録する（推測URL・404・報道記事は入れない。見つからないカテゴリは `[]` とし、`notes` に理由を書く）。
3. 各URLには `url`, `title`, `published_at`（分かる範囲）, `checked_at`（"2026-12-01"）を持たせる。

完了後、`data/source_index.json` のみコミットしてください（メッセージ：`chore(phase1): 全14党の一次資料URL一覧 source_index.json を作成`）。
報告：党ごとの取得URL数、見つからなかったカテゴリと理由、`git log --oneline -3`。
```

---

## 2. 【高精度・推奨】小バッチ調査プロンプト（1チャット2〜3項目）

精度を高く保つため、1チャットあたり **2〜3項目** に分けるのが最も安定します（推奨分割：`P01〜P02`、`P03〜P05`、`M01〜M03`、`O01〜O02`、`M04〜M06`、`M07〜M09`）。  
※`data/source_index.json` を作らずに始める場合は `@data/source_index.json` を削除してください。

```text
@DESIGN.md @data/parties.json @data/items.json @data/phase0-summary.md @data/source_index.json

目的：Phase 1 調査として、以下の対象項目を上から順に1項目ずつ高精度で完了させてください。

対象項目（精度重視のため2〜3項目単位）：
- P01：目指す社会
- P02：日米安保・自衛隊の役割

各項目での手順（1項目ごとに完了→URL実在・抜粋照合→コミットしてから次へ進む）：
1. `data/items.json` の定義と `position_tags`、`data/parties.json` の全14党を確認する。
2. 全14党の一次資料URLを実際に開いて本文を確認し、**原文からそのまま40字以内の `excerpt` を抜き出してから** `summary` と `position_tag` を記述する（記憶による記述・推測埋めは禁止）。
3. `data/cells/{項目ID}.json` に出力する（`checked_at: "2026-12-01"`, `researcher: "cursor:grok-4.7-high-fast"`, `verifier: null`）。
4. `powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1 -ItemId {項目ID} -CheckUrls` を実行し、エラー0件（Validation PASSED）にする。WARN が出た場合は実ページを再確認し、抜粋の修正または `notes` への根拠追記を行う。
5. `DESIGN.md` 8-2 のコミットメッセージ形式で、その1ファイルのみを単独コミットする。

最終報告：
- 項目×党の `status` 一覧表
- `needs_check` / `not_stated` とした党と理由
- 解釈に迷った点・WARN が残った場合の理由
- `git log --oneline -5`
```

---

## 3. 【最高精度・単項目用】1項目だけ調査するプロンプト（`DESIGN.md` 8-2 準拠）

`{項目ID}` `{項目名}` を差し替えて使います。

```text
@DESIGN.md @data/parties.json @data/items.json @data/phase0-summary.md

目的：項目「{項目ID}：{項目名}」について全14党の立場を一次資料に基づき調査し、`data/cells/{項目ID}.json` を作成・コミットしてください。

手順：
1. `data/parties.json` の全14党について一次資料を実際に開いて本文を確認し、原文から40字以内の `excerpt` を抜き出してから `data/cells/{項目ID}.json` に出力する（`researcher: "cursor:grok-4.7-high-fast"`, `verifier: null`）。
2. `powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1 -ItemId {項目ID} -CheckUrls` を実行し、Validation PASSED を確認する。
3. `DESIGN.md` 8-2 の形式でコミットする。

完了報告：党ごとの `status` 一覧、`needs_check`/`not_stated` の理由、解釈に迷った点、`git log --oneline -3`。
```

---

## 4. 【実態データ用】`D01`（収入の内訳）専用プロンプト

数値集計と年次統一が必要なため、単独チャットで実行してください。

```text
@DESIGN.md @data/parties.json @data/items.json @data/phase0-summary.md

目的：項目「D01：収入の内訳」を全14党について調査し、`data/cells/D01.json` を作成・コミットしてください。

手順：
1. 総務省公表の最新年次（2026年12月時点で公表済みの最新年次、原則2025年分＝令和7年分）の政治資金収支報告書（政党本部・総務大臣届出分）を一次資料として確認し、全党で年次と基準を揃える。
2. `DESIGN.md` 5-2・5-3 の `figures` 形式で `data/cells/D01.json` を作成する（`researcher: "cursor:grok-4.7-high-fast"`, `verifier: null`）。
   - `inochi` は対象年次が旧党名「れいわ新選組」名義である旨を `notes` に明記する。
   - 対象年次の収支報告書が存在しない2026年結党の党（`minkai`・`chudo`・`genzei` 等）は推測せず `position_tag: "該当データなし"`、`status: "not_stated"` とし理由を `notes` に書く。
   - PDF等で数値が確認できない党は推測で0埋めせず `status: "needs_check"` とし、確認先URLを `notes` に書く。
3. `powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1 -ItemId D01 -CheckUrls` を実行し、Validation PASSED を確認してから `DESIGN.md` 8-2 の形式でコミットする。

完了報告：採用した年次・基準、党ごとの `status`、数値確認できた党／できなかった党の理由、`git log --oneline -3`。
```
