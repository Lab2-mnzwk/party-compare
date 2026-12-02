# 数値の拾い出し結果と既存データの突き合わせ

| 一致 | 食い違い | 対応する行が見つからない |
|---:|---:|---:|
| 117件 | 4件 | 2件 |

両方に行があり、拾い出しの値が空欄だった 18件は件数表の集計外です。これらは拾い出しで対象外だった寄附元別の行です。

党・項目ID・数字の名前で照合しました。金額は円に換算して完全一致を確認し、対象年は年で照合しました。出典URLは数値検証用一覧のページ付きURLを使用し、一覧にない行には既存データの出典を使用しました。

再実行コマンドは `pwsh -File scripts/compare_numeric.ps1` です。

## 食い違い

| 党 | 項目ID | 数字の名前 | data の値 | 拾い出しの値 | 出典URL |
|---|---|---|---:|---:|---|
| 立憲民主党 | D01 | 機関紙等事業収入（円） | 36,664,010円 | 36,664,000円 | [PDF 3頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000110_040701.pdf#page=3) |
| 立憲民主党 | D01 | その他（本年収入額から一覧の他の収入区分を差し引いた額、円） | 2,223,334,281円 | 2,223,334,291円 | [PDF 2頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000110_040701.pdf#page=2)・[PDF 3頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000110_040701.pdf#page=3)・[PDF 4頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000110_040701.pdf#page=4) |
| 日本共産党 | D01 | 党費（円） | 468,519,119円 | 468,519,919円 | [PDF 2頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000090_228001.pdf#page=2) |
| 日本共産党 | D01 | その他（本年収入額から一覧の他の収入区分を差し引いた額、円） | 1,640,350,941円 | 1,640,350,141円 | [PDF 2頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000090_228001.pdf#page=2)・[PDF 3頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000090_228001.pdf#page=3)・[PDF 5頁](https://www.soumu.go.jp/main_content/001102795.pdf#page=5) |

## 対応する行が見つからない

| 党 | 項目ID | 数字の名前 | data の値 | 拾い出しの値 | 出典URL |
|---|---|---|---:|---:|---|
| 自由民主党 | D02b | 一般財団法人国民政治協会への寄附年額・法人その他の団体（トヨタ自動車株式会社、円） | —（行なし） | —（空欄） | [PDF 52頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/007210_192819.pdf#page=52) |
| 自由民主党 | D02b | 一般財団法人国民政治協会への寄附年額・法人その他の団体（一般社団法人日本鉄鋼連盟、円） | 70,000,000円 | —（行なし） | [資料](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/007210_192818.pdf) |

## 拾い出しの値が空欄

| 党 | 項目ID | 数字の名前 | data の値 | 拾い出しの値 | 出典URL |
|---|---|---|---:|---:|---|
| 自由民主党 | D02b | 党本部への寄附年額・法人その他の団体（GMOグローバルサイン（株）、円） | 1,740,200円 | —（空欄） | [PDF 11頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000050_113704.pdf#page=11) |
| 自由民主党 | D02b | 党本部への寄附年額・政治団体（清和政策研究会、円） | 238,629,579円 | —（空欄） | [PDF 109頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000050_113704.pdf#page=109) |
| 自由民主党 | D02b | 党本部への寄附年額・政治団体（志帥会、円） | 214,537,269円 | —（空欄） | [PDF 109頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000050_113704.pdf#page=109) |
| 自由民主党 | D02b | 党本部への寄附年額・政治団体（九州国会議員の会、円） | 14,478,177円 | —（空欄） | [PDF 111頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000050_113704.pdf#page=111) |
| 自由民主党 | D02b | 党本部への寄附年額・党自身の政治資金団体（一般財団法人 国民政治協会、円） | 2,300,000,000円 | —（空欄） | [PDF 12頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000050_113704.pdf#page=12) |
| 自由民主党 | D02b | 一般財団法人国民政治協会への寄附年額・法人その他の団体（一般社団法人日本自動車工業会、円） | 78,000,000円 | —（空欄） | [PDF 70頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/007210_192818.pdf#page=70) |
| 自由民主党 | D02b | 一般財団法人国民政治協会への寄附年額・法人その他の団体（一般社団法人日本電機工業会、円） | 77,000,000円 | —（空欄） | [PDF 71頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/007210_192818.pdf#page=71) |
| 立憲民主党 | D02b | 党本部への寄附年額・法人その他の団体（GMOグローバルサイン（株）、円） | 563,200円 | —（空欄） | [PDF 27頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000110_040701.pdf#page=27) |
| 国民民主党 | D02b | 党本部への寄附年額・法人その他の団体（株式会社アスリー、円） | 500,000円 | —（空欄） | [PDF 62頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000020_045603.pdf#page=62) |
| 国民民主党 | D02b | 党本部への寄附年額・法人その他の団体（株式会社NOSAN、円） | 300,000円 | —（空欄） | [PDF 62頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000020_045603.pdf#page=62) |
| 国民民主党 | D02b | 党本部への寄附年額・法人その他の団体（GMOグローバルサイン株式会社、円） | 193,600円 | —（空欄） | [PDF 62頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000020_045603.pdf#page=62) |
| いのちの党 | D02b | 党本部への寄附年額・法人その他の団体（株式会社 ソリューション開発、円） | 1,000,000円 | —（空欄） | [PDF 51頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000120_042903.pdf#page=51) |
| いのちの党 | D02b | 党本部への寄附年額・法人その他の団体（株式会社 ネオネクリエーション、円） | 1,000,000円 | —（空欄） | [PDF 51頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000120_042903.pdf#page=51) |
| いのちの党 | D02b | 党本部への寄附年額・法人その他の団体（オフィス・まかべ 株式会社、円） | 550,000円 | —（空欄） | [PDF 51頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000120_042903.pdf#page=51) |
| いのちの党 | D02b | 党本部への寄附年額・政治団体（れいわ新選組参議院宮城県総支部、円） | 123,023円 | —（空欄） | [PDF 53頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000120_042903.pdf#page=53) |
| チームみらい | D02b | 党本部への寄附年額・政治団体（デジタル民主主義を考える会、円） | 21,000,000円 | —（空欄） | [PDF 25頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000060_0092.pdf#page=25) |
| チームみらい | D02b | 党本部への寄附年額・政治団体（須田英太郎後援会、円） | 6,099,340円 | —（空欄） | [PDF 25頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000060_0092.pdf#page=25) |
| チームみらい | D02b | 党本部への寄附年額・政治団体（高山聡史後援会、円） | 5,999,340円 | —（空欄） | [PDF 25頁](https://www.soumu.go.jp/senkyo/seiji_s/seijishikin/contents/SS20261127/000060_0092.pdf#page=25) |
