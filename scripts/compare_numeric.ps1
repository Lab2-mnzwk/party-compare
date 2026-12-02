#Requires -Version 7.0
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$itemIds = @('D01', 'D02b')
$unitFactors = @{ 円 = 1; 千円 = 1000; 万円 = 10000; 百万円 = 1000000; 億円 = 100000000; 年 = 1 }
$culture = [Globalization.CultureInfo]::InvariantCulture

function Get-ComparisonKey($party, $item, $name) {
  # Keep the donor or amount description. Only the unit at the end is interchangeable.
  $label = $name.Trim().Normalize([Text.NormalizationForm]::FormKC)
  $label = $label -replace '\((円|千円|万円|百万円|億円)\)$', ''
  $label = $label -replace '、(円|千円|万円|百万円|億円)\)$', ')'
  return ($party.Trim(), $item.Trim(), $label -join [char]0x1f)
}

function Add-Figure($index, $party, $item, $name, $value, $unit, $urls = @()) {
  $key = Get-ComparisonKey $party $item $name
  if ($index.Contains($key)) {
    throw "Duplicate numeric figure: $party / $item / $name"
  }

  $amount = $null
  $comparisonUnit = ''
  if (-not [string]::IsNullOrWhiteSpace([string]$value)) {
    if (-not $unitFactors.ContainsKey($unit)) {
      throw "Unknown unit '$unit': $party / $item / $name"
    }
    $amount = [decimal]::Parse([string]$value, [Globalization.NumberStyles]::Number, $culture) * $unitFactors[$unit]
    $comparisonUnit = if ($unit -eq '年') { '年' } else { '円' }
  }

  $index[$key] = [pscustomobject]@{
    Party = $party
    Item = $item
    Name = $name
    Amount = $amount
    Unit = $comparisonUnit
    Urls = $urls
  }
}

function Get-MarkdownValue($figure) {
  if ($null -eq $figure) { return '—（行なし）' }
  if ($null -eq $figure.Amount) { return '—（空欄）' }
  return $figure.Amount.ToString('#,0.############################', $culture) + $figure.Unit
}

function Get-MarkdownLinks($urls) {
  $links = foreach ($url in ($urls | Select-Object -Unique)) {
    $label = if ($url -match '#page=(\d+)$') { "PDF $($Matches[1])頁" } else { '資料' }
    "[$label]($url)"
  }
  if ($links) { return $links -join '・' }
  return '—'
}

$parties = Get-Content -LiteralPath (Join-Path $root 'data/parties.json') -Raw -Encoding utf8 | ConvertFrom-Json
$partyNames = @{}
foreach ($party in $parties.parties) {
  $partyNames[$party.id] = $party.name
}

$stored = [ordered]@{}
foreach ($item in $itemIds) {
  $cells = Get-Content -LiteralPath (Join-Path $root "data/cells/$item.json") -Raw -Encoding utf8 |
    ConvertFrom-Json -AsHashtable
  foreach ($cell in $cells) {
    $figures = $cell['figures']
    if ($null -eq $figures) { continue }

    $party = $partyNames[$cell['party']]
    $unit = $figures['unit']
    $sourceUrls = @($cell['sources'] | ForEach-Object { $_['url'] })
    Add-Figure $stored $party $item '対象年' $figures['year'] '年' $sourceUrls

    if ($item -eq 'D01') {
      foreach ($entry in $figures['values'].GetEnumerator()) {
        $name = if ($entry.Key -eq 'その他') {
          "その他（本年収入額から一覧の他の収入区分を差し引いた額、$unit）"
        } else {
          "$($entry.Key)（$unit）"
        }
        Add-Figure $stored $party $item $name $entry.Value $unit $sourceUrls
      }
      continue
    }

    foreach ($entry in $figures['values'].GetEnumerator()) {
      Add-Figure $stored $party $item "党本部の$($entry.Key)合計（$unit）" $entry.Value $unit $sourceUrls
    }
    if ($figures['main_donors']) {
      foreach ($group in $figures['main_donors'].GetEnumerator()) {
        foreach ($donor in $group.Value) {
          $name = "党本部への寄附年額・$($group.Key)（$($donor['name'])、$unit）"
          Add-Figure $stored $party $item $name $donor['amount'] $unit $sourceUrls
        }
      }
    }

    $organization = $figures['political_funding_organization']
    if ($null -eq $organization -or $null -eq $organization['values']) { continue }
    foreach ($entry in $organization['values'].GetEnumerator()) {
      $name = "$($organization['name'])の$($entry.Key)合計（$unit）"
      Add-Figure $stored $party $item $name $entry.Value $unit $sourceUrls
    }
    foreach ($donor in $organization['main_corporate_donors']) {
      $name = "$($organization['name'])への寄附年額・法人その他の団体（$($donor['name'])、$unit）"
      $donorUrls = @(
        foreach ($source in $cell['sources']) {
          if ($source['excerpt'] -and $donor['name'].Contains($source['excerpt'])) { $source['url'] }
        }
      )
      if (-not $donorUrls) { $donorUrls = $sourceUrls }
      Add-Figure $stored $party $item $name $donor['amount'] $unit $donorUrls
    }
  }
}

$picked = [ordered]@{}
foreach ($row in (Import-Csv -LiteralPath (Join-Path $root 'reports/numeric-extracted.csv') -Encoding utf8)) {
  if ($row.項目ID -in $itemIds) {
    Add-Figure $picked $row.党 $row.項目ID $row.'数字の名前' $row.'拾った数字' $row.単位
  }
}

# This CSV supplies the URLs and PDF locators. The extraction CSV supplies the values.
$targets = @{}
foreach ($row in (Import-Csv -LiteralPath (Join-Path $root 'reports/numeric-targets.csv') -Encoding utf8)) {
  if ($row.項目 -in $itemIds) {
    $key = Get-ComparisonKey $row.党 $row.項目 $row.'数字の名前'
    if ($targets.ContainsKey($key)) { throw "Duplicate source target: $key" }
    $targets[$key] = @($row.'出典URL（ページ番号つき）' -split '\s*\|\s*' | Where-Object { $_ })
  }
}

$matchCount = 0
$sections = [ordered]@{
  '食い違い' = [Collections.Generic.List[string]]::new()
  '対応する行が見つからない' = [Collections.Generic.List[string]]::new()
  '拾い出しの値が空欄' = [Collections.Generic.List[string]]::new()
}
foreach ($key in ($picked.Keys + $stored.Keys | Select-Object -Unique)) {
  $data = $stored[$key]
  $extracted = $picked[$key]
  if ($null -eq $data -or $null -eq $extracted) {
    $section = '対応する行が見つからない'
  } elseif ($null -eq $extracted.Amount) {
    $section = '拾い出しの値が空欄'
  } elseif ($data.Unit -ne $extracted.Unit) {
    throw "Incompatible units: $($data.Party) / $($data.Item) / $($data.Name)"
  } elseif ($data.Amount -eq $extracted.Amount) {
    $matchCount++
    continue
  } else {
    $section = '食い違い'
  }
  $entry = $extracted ?? $data
  $urls = if ($targets[$key]) { $targets[$key] } elseif ($data) { $data.Urls }
  $label = $entry.Name.Replace('|', '\|')
  $sections[$section].Add("| $($entry.Party) | $($entry.Item) | $label | $(Get-MarkdownValue $data) | $(Get-MarkdownValue $extracted) | $(Get-MarkdownLinks $urls) |")
}

$lines = @(
  '# 数値の拾い出し結果と既存データの突き合わせ'
  ''
  '| 一致 | 食い違い | 対応する行が見つからない |'
  '|---:|---:|---:|'
  "| $($matchCount)件 | $($sections['食い違い'].Count)件 | $($sections['対応する行が見つからない'].Count)件 |"
  ''
  "両方に行があり、拾い出しの値が空欄だった $($sections['拾い出しの値が空欄'].Count)件は件数表の集計外です。これらは拾い出しで対象外だった寄附元別の行です。"
  ''
  '党・項目ID・数字の名前で照合しました。金額は円に換算して完全一致を確認し、対象年は年で照合しました。出典URLは数値検証用一覧のページ付きURLを使用し、一覧にない行には既存データの出典を使用しました。'
  ''
  '再実行コマンドは `pwsh -File scripts/compare_numeric.ps1` です。'
)
foreach ($section in $sections.Keys) {
  $lines += '', "## $section", ''
  if ($sections[$section].Count) {
    $lines += '| 党 | 項目ID | 数字の名前 | data の値 | 拾い出しの値 | 出典URL |'
    $lines += '|---|---|---|---:|---:|---|'
    $lines += $sections[$section].ToArray()
  } else {
    $lines += '該当なし。'
  }
}

$reportPath = Join-Path $root 'reports/numeric-compare.md'
$newline = [char]10
[IO.File]::WriteAllText($reportPath, ($lines -join $newline) + $newline)
