#Requires -Version 7.0
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$root = Split-Path -Parent $PSScriptRoot
$cellsDir = Join-Path $root 'data/cells'
$reportsDir = Join-Path $root 'reports'

function Invoke-RepositoryGit {
  $result = & git -C $root @args
  if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') failed (exit $LASTEXITCODE)" }
  return $result
}

# Compare existing cells against their parent versions. The first appearance of a
# party/item pair and changes to other fields do not qualify.
$changed = @{}
$history = Invoke-RepositoryGit log '--format=%H%x09%h%x09%s' --extended-regexp '--grep=^(data|fix)\(' -- data/cells
foreach ($entry in $history) {
  $commit, $shortId, $subject = $entry -split "\t", 3
  $paths = Invoke-RepositoryGit diff-tree --no-commit-id --name-only --diff-filter=M -r $commit -- data/cells
  foreach ($path in $paths | Where-Object { $_ -like '*.json' }) {
    $previous = (Invoke-RepositoryGit show "$($commit)^:$path" | Out-String) | ConvertFrom-Json
    $current = (Invoke-RepositoryGit show "$($commit):$path" | Out-String) | ConvertFrom-Json
    $previousByParty = @{}
    foreach ($cell in $previous) { $previousByParty[$cell.party] = $cell }

    foreach ($cell in $current) {
      $key = "$($cell.item)/$($cell.party)"
      $old = $previousByParty[$cell.party]
      if ($old -and -not $changed.ContainsKey($key) -and
          ($old.position_tag -cne $cell.position_tag -or $old.summary -cne $cell.summary)) {
        $changed[$key] = "$shortId $subject"
      }
    }
  }
}

$flagged = @{}
function Add-ReportReference($key, $reference) {
  $flagged[$key] = @($flagged[$key] | Where-Object { $_ }) + $reference
}

# The batch report uses a party heading and a separate line for suggestions.
$batch = 'phase2-verify-batch2.md'
$item = ''
$key = ''
foreach ($line in Get-Content -LiteralPath (Join-Path $reportsDir $batch) -Encoding utf8) {
  if ($line -match '^### ([A-Z]\d{2}[ab]?) ') {
    $item = $Matches[1]
    $key = ''
  } elseif ($item -and $line -match '^- \*\*.+（([a-z0-9]+)）：([^*]+)\*\*$') {
    $key = "$item/$($Matches[1])"
    if ($Matches[2] -match '^(修正が必要|根拠として不適切|確認できない)') {
      Add-ReportReference $key "$batch 第5節（$item）"
    }
  } elseif ($key -and $line -match '^  - 修正案：(.+)' -and $Matches[1].Trim() -ne 'なし') {
    Add-ReportReference $key "$batch 第5節（$item）"
  }
}

# These references name cells in cross-cell remarks or in sections that use
# different layouts, including the numbered rechecks and the numeric audit.
$otherReferences = @{
  'M04/komei'    = @("$batch 第5節（M04、自民の留意）")
  'M08a/komei'   = @("$batch 第5節（M08a、確認範囲が引用ページのみ）")
  'D02a/inochi'  = @("$batch 第5節（D02a、チームみらいの留意）")
  'D02a/ishin'   = @("$batch 第5節（D02a、確認範囲が引用ページのみ）")
  'D02a/jcp'     = @("$batch 第5節（D02a、確認範囲が引用ページのみ）")
  'O01/mirai'    = @("$batch 第5節（O01、党首選挙規則の本文が未確認）")
  'M04/ishin'    = @('phase2-verify-batch2-recheck.md 第3.1節')
  'M06/mirai'    = @('phase2-verify-batch2-recheck.md 第3.2節')
  'M07/ishin'    = @('phase2-verify-batch2-recheck.md 第3.3節')
  'M07/sanseito' = @('phase2-verify-batch2-recheck.md 第3.4節')
  'M08b/sanseito'= @('phase2-verify-batch2-recheck.md 第3.5節')
  'M09/ishin'    = @('phase2-verify-batch2-recheck.md 第3.6節')
  'M02/sanseito' = @('phase2-verify-batch2-recheck.md 第3.7節')
  'P04/sanseito' = @('phase2-verify-batch2-recheck.md 第3.8節')
  'D02b/ldp'     = @('phase2-verify-batch2-recheck.md 第4.3・4.4節', 'numeric-compare.md「対応する行が見つからない」節')
  'D01/cdp'      = @('numeric-recheck.md 第2.1・2.3節', 'numeric-compare.md「食い違い」節')
  'D01/jcp'      = @('numeric-recheck.md 第2.2・2.3節', 'numeric-compare.md「食い違い」節')
}
foreach ($entry in $otherReferences.GetEnumerator()) {
  foreach ($reference in $entry.Value) { Add-ReportReference $entry.Key $reference }
}

$parties = Get-Content -LiteralPath (Join-Path $root 'data/parties.json') -Raw -Encoding utf8 | ConvertFrom-Json
$items = Get-Content -LiteralPath (Join-Path $root 'data/items.json') -Raw -Encoding utf8 | ConvertFrom-Json
$partyNames = @{}
$itemNames = @{}
foreach ($party in $parties.parties) { $partyNames[$party.id] = $party.name }
foreach ($item in $items.items) { $itemNames[$item.id] = $item.name }

$seen = @{}
$rows = foreach ($file in Get-ChildItem -LiteralPath $cellsDir -Filter '*.json' -File) {
  $cells = Get-Content -LiteralPath $file.FullName -Raw -Encoding utf8 | ConvertFrom-Json
  foreach ($cell in $cells) {
    $key = "$($cell.item)/$($cell.party)"
    if ($seen.ContainsKey($key) -or -not $itemNames.ContainsKey($cell.item) -or
        -not $partyNames.ContainsKey($cell.party)) {
      throw "Unrecognized or duplicate cell $key in $($file.Name)"
    }
    $seen[$key] = $true

    if ($changed.ContainsKey($key)) {
      $priority = 'A'
      $reason = $changed[$key]
    } elseif ($flagged.ContainsKey($key)) {
      $priority = 'B'
      $reason = ($flagged[$key] | Select-Object -Unique) -join '／'
    } elseif ($cell.item -in 'D01', 'D02b', 'D04') {
      $priority = 'C'
      $reason = '数値項目'
    } elseif ($cell.position_tag -eq '明記なし') {
      $priority = 'D'
      $reason = '区分が明記なし'
    } else {
      $priority = 'E'
      $reason = '通常確認'
    }

    $url = ''
    $excerpt = ''
    if ($cell.sources.Count -gt 0) {
      $url = $cell.sources[0].url
      $excerpt = $cell.sources[0].excerpt
    }

    [pscustomobject][ordered]@{
      '優先度' = $priority
      '項目ID' = $cell.item
      '項目名' = $itemNames[$cell.item]
      '党' = $partyNames[$cell.party]
      position_tag = $cell.position_tag
      summary = $cell.summary
      '根拠URL（1件目）' = $url
      'excerpt（1件目）' = $excerpt
      status = $cell.status
      '優先の理由' = $reason
      '判定' = ''
      'メモ' = ''
    }
  }
}

$checklistPath = Join-Path $reportsDir 'phase3-checklist.csv'
$rows | Sort-Object -Culture ja-JP -Property '優先度', '項目ID', '党' |
  Export-Csv -LiteralPath $checklistPath -NoTypeInformation -Encoding utf8BOM
