#Requires -Version 7.0
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$parties = (Get-Content -LiteralPath (Join-Path $root 'data/parties.json') -Raw -Encoding utf8 | ConvertFrom-Json).parties
$items = (Get-Content -LiteralPath (Join-Path $root 'data/items.json') -Raw -Encoding utf8 | ConvertFrom-Json).items
$partyOrder = $parties | Sort-Object -Stable -Property { $_.category -ne '国政政党' }
$partyIds = $parties.id

function ConvertTo-MarkdownCell([string]$value) {
  return $value.Replace('\', '\\').Replace('|', '\|') -replace '\r?\n', '<br>'
}

$lines = @(
  '# Phase 3 横読み用の項目別要約'
  ''
  foreach ($item in $items) {
    "## $($item.id) $($item.name)"
    ''
    "区分の選択肢は「$($item.position_tags -join '／')」です。"
    ''

    $cellsByParty = @{}
    $cellsPath = Join-Path $root "data/cells/$($item.id).json"
    if (Test-Path -LiteralPath $cellsPath -PathType Leaf) {
      $cells = Get-Content -LiteralPath $cellsPath -Raw -Encoding utf8 | ConvertFrom-Json
      foreach ($cell in $cells) {
        if ($cell.item -ne $item.id -or $cell.party -notin $partyIds -or $cellsByParty.ContainsKey($cell.party)) {
          throw "Unexpected or duplicate cell $($cell.item)/$($cell.party) in $cellsPath"
        }
        $cellsByParty[$cell.party] = $cell
      }
    }
    if ($cellsByParty.Count -lt $parties.Count) {
      '「—」は比較データが未作成のマスです。'
      ''
    }

    '| 党 | position_tag | summary |'
    '|---|---|---|'
    foreach ($party in $partyOrder) {
      $name = $party.name
      if ($party.category -ne '国政政党') { $name += '（参考欄）' }
      $cell = $cellsByParty[$party.id]
      $tag = '—'
      $summary = '—'
      if ($null -ne $cell) {
        $tag = ConvertTo-MarkdownCell $cell.position_tag
        $summary = ConvertTo-MarkdownCell $cell.summary
      }
      "| $(ConvertTo-MarkdownCell $name) | $tag | $summary |"
    }
    ''
  }
)
[IO.File]::WriteAllText((Join-Path $root 'reports/phase3-rowread.md'), ($lines -join [char]10))
