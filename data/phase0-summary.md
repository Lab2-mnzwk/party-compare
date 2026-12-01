# Phase 0 調査まとめ（他モデル引き継ぎ用）

- 確認日：2026年12月1日
- 対象：`DESIGN.md` 3章・4章に基づく対象政党リストおよび比較項目一覧の確定
- 出力ファイル：
  - `data/parties.json`（確定した14政党・団体）
  - `data/items.json`（比較20項目・`position_tags`・優先順位）

---

## 1. Phase 0 で確定した方針（暫定リストとの差分）

| 項目 | 決定内容 |
|---|---|
| れいわ新選組の党名・ID | **いのちの党**へ変更（2026年8月6日に党名変更）、ID は **`inochi`** に変更 |
| 中道改革連合（衆1・清算手続き中） | **対象に含める**（ID：`chudo`） |
| 減税日本・ゆうこく連合（衆1・政党要件喪失） | **対象に含める**（ID：`genzei`） |

※`DESIGN.md` 自体は依頼条件に従い未編集のまま保持しています。Phase 1 以降の調査・検証は **`data/parties.json`** と **`data/items.json`** を正として参照してください。

---

## 2. 対象14政党・団体一覧（2026年12月1日現在）

| ID | 政党・団体名 | 区分 | 衆議院 | 参議院 | 合計 | 確認した公式URL |
|---|---|---|---:|---:|---:|---|
| `ldp` | 自由民主党 | 国政政党 | 315（※1） | 100（※1） | 415 | https://www.jimin.jp/ <br> https://www.jimin.jp/member/ |
| `ishin` | 日本維新の会 | 国政政党 | 36 | 19 | 55 | https://o-ishin.jp/ <br> https://o-ishin.jp/member/shugiin/ <br> https://o-ishin.jp/member/sangiin/ |
| `minkai` | 民主改革の会 | 国政政党 | 18 | 0 | 18 | https://note.com/drp_japan2026 <br> https://note.com/drp_japan2026/n/n4b5501e6069d |
| `cdp` | 立憲民主党 | 国政政党 | 0 | 39（※2） | 39 | https://cdp-japan.jp/ <br> https://cdp-japan.jp/members/house/councillors |
| `komei` | 公明党 | 国政政党 | 28（※3） | 21 | 49 | https://www.komei.or.jp/ <br> https://www.komei.or.jp/member/ |
| `dpfp` | 国民民主党 | 国政政党 | 28 | 25 | 53 | https://new-kokumin.jp/ <br> https://new-kokumin.jp/member-representatives <br> https://new-kokumin.jp/member-councillors |
| `sanseito` | 参政党 | 国政政党 | 15 | 15 | 30 | https://sanseito.jp/ <br> https://sanseito.jp/member/ |
| `jcp` | 日本共産党 | 国政政党 | 4 | 7 | 11 | https://www.jcp.or.jp/ <br> https://www.jcp.or.jp/web_member/ |
| `inochi` | いのちの党（旧：れいわ新選組） | 国政政党 | 1（※4） | 5 | 6 | https://inochinoto.jp/ <br> https://inochinoto.jp/member/ |
| `sdp` | 社会民主党 | 国政政党 | 0 | 2 | 2 | https://sdp.or.jp/ <br> https://sdp.or.jp/member/ |
| `mirai` | チームみらい | 国政政党 | 11 | 1（※5） | 12 | https://team-mir.ai/ <br> https://team-mir.ai/about |
| `hoshu` | 日本保守党 | 国政政党 | 0 | 2 | 2 | https://hoshuto.jp/ <br> https://hoshuto.jp/member/parliament/ |
| `chudo` | 中道改革連合 | 国政政党（清算手続き中） | 1（※6） | 0 | 1 | https://craj.jp/ <br> https://craj.jp/member/4108 |
| `genzei` | 減税日本・ゆうこく連合 | 政治団体（政党要件喪失） | 1（※7） | 0 | 1 | http://genzeiyukoku.jp/ |

### 議席数の注記
- ※1 `ldp`：会派「自由民主党・無所属の会」の人数。別途、衆院議長（森英介）・参院議長（関口昌一）が会派離脱中。
- ※2 `cdp`：参院会派「立憲民主・無所属」の人数。別途、参院副議長（福山哲郎）が会派離脱中。
- ※3 `komei`：党公式（2026年10月31日現在）の衆28・参21。衆院のうち27名は統一会派「中道」、1名（石井啓一・衆院副議長）は会派「無所属」。
- ※4 `inochi`：衆院1名（山本ジョージ・代表）は衆院会派「無所属」。参院5名は会派「いのちの党」。
- ※5 `mirai`：参院会派「チームみらい・無所属の会」（2名）のうち、党所属は安野貴博1名のみ（尾辻朋実は無所属で未入党）。
- ※6 `chudo`：統一会派「中道」に所属する代表・渡辺創1名のみ残籍。
- ※7 `genzei`：河村たかし（愛知1区）1名。衆院会派は「無所属」。

---

## 3. 確認した国会公式ページ（両院検算用）

- **衆議院**（定数465／欠員1・令和8年9月28日現在）
  - https://www.shugiin.go.jp/internet/itdb_annai.nsf/html/statics/shiryo/kaiha_m.htm
  - 統一会派「中道」（47名）内訳：公明党 27、民主改革の会 18、中道改革連合 1（渡辺創）、無所属 1（大島敦）
  - 会派「志士の会」（2名）：泉健太・緒方林太郎（いずれも無所属、政党ではない）
  - 会派「無所属」（6名）：森英介（衆院議長）、石井啓一（衆院副議長・公明党）、山本ジョージ（いのちの党）、河村たかし（減税日本・ゆうこく連合）、中村はやと（無所属）、渡辺真太朗（無所属）
- **参議院**（定数248／欠員2・令和8年11月30日現在）
  - https://www.sangiin.go.jp/japanese/joho1/kousei/giin/222/giinsu.htm
  - 会派「沖縄の風」（2名）：伊波洋一・高良沙哉（いずれも無所属、政党ではない）
  - 「各派に属しない議員」（7名）：関口昌一（参院議長）、福山哲郎（参院副議長）、泉房穂・齊藤健一郎（元NHK党、2025年11月離党）・ながえ孝子・平山佐知子・望月良男（いずれも無所属）

---

## 4. Phase 1（他モデルによる調査）での注意点

1. **`minkai`（民主改革の会）**：独立サイトがなく `https://note.com/drp_japan2026` が公式一次資料。綱領・規約は `https://note.com/drp_japan2026/n/n4b5501e6069d`（基本情報・2026年10月現在）に掲載されている。2026年9月結党のため、2025年分の政治資金収支報告書（D01等）は存在しない点に注意。
2. **`inochi`（いのちの党）**：2026年8月6日に「れいわ新選組」から改称。現在の一次資料は `https://inochinoto.jp/` だが、2025年分以前の政治資金収支報告書・政党交付金資料（D01/D04/M03等）は旧党名「れいわ新選組」名義になる。
3. **`chudo`（中道改革連合）**：2026年1月結成・9月分裂・清算手続き中。綱領・基本政策等は `https://craj.jp/` に残存しているが、今後の政党活動は終了方向である点を `notes` に補足するのが望ましい。2025年分収支報告書は存在しない。
4. **`genzei`（減税日本・ゆうこく連合）**：2026年1月結成・2月衆院選後に政党要件喪失。公式サイトは `http://genzeiyukoku.jp/`（HTTPS非対応、2026年1月末以降更新停止）で記載項目が極めて限定的。一次資料が見つからない項目は推測せず `status: "not_stated"` とすること。
5. **調査の優先順位（`DESIGN.md` 4-2）**：
   - 第1弾：`P01`〜`P05`、`M01`〜`M03`、`D01`
   - 第2弾：`O01`、`O02`、`M04`〜`M09`、`D02`、`D04`
   - 第3弾：`D03`（集計方法を別途設計後）
6. **共通ルール（`DESIGN.md` 5章・6章・7章）**：
   - 1項目×全14党を `data/cells/{項目ID}.json` に出力する。
   - 一次資料のみを `sources` に入れ、`excerpt` は40字以内、`summary` は自分の言葉で80字程度まで。
   - `status` は `researched` / `needs_check` / `not_stated` のみ（`verified` は人による Phase 3 のみ）。
