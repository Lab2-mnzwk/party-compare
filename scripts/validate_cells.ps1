<#
.SYNOPSIS
  party-compare Phase 1 / Phase 2 データ検証スクリプト（ハーネス／ガードレール）

.DESCRIPTION
  data/cells/{項目ID}.json が DESIGN.md・data/parties.json・data/items.json の
  ルールを満たしているか機械チェックします。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1 -ItemId P01
  powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1
#>
[CmdletBinding()]
param(
  [string]$ItemId = "",
  [switch]$AllowVerified
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repoRoot = Split-Path -Parent $PSScriptRoot
$partiesPath = Join-Path $repoRoot 'data\parties.json'
$itemsPath = Join-Path $repoRoot 'data\items.json'
$cellsDir = Join-Path $repoRoot 'data\cells'

if (-not (Test-Path $partiesPath)) { Write-Error "Missing $partiesPath"; exit 1 }
if (-not (Test-Path $itemsPath)) { Write-Error "Missing $itemsPath"; exit 1 }

$partiesData = Get-Content -Raw -Encoding UTF8 $partiesPath | ConvertFrom-Json
$itemsData = Get-Content -Raw -Encoding UTF8 $itemsPath | ConvertFrom-Json

$expectedPartyIds = @($partiesData.parties | ForEach-Object { $_.id })
$itemsById = @{}
foreach ($it in $itemsData.items) {
  $itemsById[$it.id] = $it
}

$allowedStatuses = if ($AllowVerified) {
  @('researched', 'verified', 'needs_check', 'not_stated')
} else {
  @('researched', 'needs_check', 'not_stated')
}

$nonPrimaryDomains = @(
  'wikipedia.org',
  'ja.wikipedia.org',
  'nhk.or.jp',
  'asahi.com',
  'yomiuri.co.jp',
  'mainichi.jp',
  'nikkei.com',
  'sankei.com',
  'jiji.com',
  'kyodo.co.jp',
  'news.yahoo.co.jp',
  'fnn.jp',
  'tbs.co.jp',
  'ntv.co.jp',
  'tv-asahi.co.jp'
)

$targetFiles = @()
if ($ItemId -ne "") {
  $single = Join-Path $cellsDir "$ItemId.json"
  if (-not (Test-Path $single)) {
    Write-Output "[FAIL] File not found: $single"
    exit 1
  }
  $targetFiles = @(Get-Item $single)
} else {
  if (Test-Path $cellsDir) {
    $targetFiles = @(Get-ChildItem -Path $cellsDir -Filter '*.json' | Sort-Object Name)
  }
}

if ($targetFiles.Count -eq 0) {
  Write-Output "[OK] No cell JSON files found in $cellsDir yet. (parties=$($expectedPartyIds.Count), items=$($itemsById.Count))"
  exit 0
}

$totalErrors = 0
$totalWarnings = 0

foreach ($file in $targetFiles) {
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
  $errors = New-Object System.Collections.Generic.List[string]
  $warnings = New-Object System.Collections.Generic.List[string]

  if (-not $itemsById.ContainsKey($stem)) {
    $errors.Add("Unknown item ID '$stem' (not defined in data/items.json)")
  }
  $itemDef = if ($itemsById.ContainsKey($stem)) { $itemsById[$stem] } else { $null }

  try {
    $raw = Get-Content -Raw -Encoding UTF8 $file.FullName
    $parsed = $raw | ConvertFrom-Json
  } catch {
    $errors.Add("Invalid JSON: $($_.Exception.Message)")
    $parsed = $null
  }

  if ($null -ne $parsed) {
    $rows = @($parsed)
    $seenParties = @{}
    $requiredFields = @('party', 'item', 'summary', 'position_tag', 'sources', 'status', 'checked_at', 'researcher', 'verifier', 'notes')

    foreach ($row in $rows) {
      $propNames = @($row.PSObject.Properties.Name)
      $pId = if ($propNames -contains 'party') { [string]$row.party } else { '<missing>' }

      foreach ($rf in $requiredFields) {
        if ($propNames -notcontains $rf) {
          $errors.Add("[$pId] Missing required field: '$rf'")
        }
      }

      if ($pId -ne '<missing>') {
        if ($expectedPartyIds -notcontains $pId) {
          $errors.Add("[$pId] Unknown party ID (not in data/parties.json)")
        }
        if ($seenParties.ContainsKey($pId)) {
          $errors.Add("[$pId] Duplicate entry for party")
        } else {
          $seenParties[$pId] = $true
        }
      }

      if ($propNames -contains 'item' -and [string]$row.item -ne $stem) {
        $errors.Add("[$pId] Field 'item' ('$($row.item)') does not match filename '$stem'")
      }

      if ($propNames -contains 'status') {
        $st = [string]$row.status
        if ($st -eq 'verified' -and -not $AllowVerified) {
          $errors.Add("[$pId] status='verified' is forbidden in Phase 1/2 (human Phase 3 only)")
        } elseif ($allowedStatuses -notcontains $st) {
          $errors.Add("[$pId] Invalid status '$st' (allowed: $($allowedStatuses -join ', '))")
        }
      }

      if ($null -ne $itemDef -and ($propNames -contains 'position_tag')) {
        $pt = [string]$row.position_tag
        $allowedTags = @($itemDef.position_tags)
        if ($allowedTags -notcontains $pt) {
          $errors.Add("[$pId] Invalid position_tag '$pt' (allowed: $($allowedTags -join ' / '))")
        }
      }

      if ($propNames -contains 'summary') {
        $sum = [string]$row.summary
        if ([string]::IsNullOrWhiteSpace($sum)) {
          $errors.Add("[$pId] Field 'summary' must not be empty")
        } elseif ($sum.Length -gt 100) {
          $warnings.Add("[$pId] Field 'summary' is $($sum.Length) chars (target ~80 chars)")
        }
      }

      if ($propNames -contains 'checked_at') {
        $ca = [string]$row.checked_at
        if ($ca -notmatch '^\d{4}-\d{2}-\d{2}$') {
          $errors.Add("[$pId] Field 'checked_at' ('$ca') must match YYYY-MM-DD")
        }
      }

      if ($propNames -contains 'researcher') {
        if ([string]::IsNullOrWhiteSpace([string]$row.researcher)) {
          $errors.Add("[$pId] Field 'researcher' must not be empty")
        }
      }

      if (-not $AllowVerified -and ($propNames -contains 'verifier') -and $null -ne $row.verifier -and [string]$row.verifier -ne "") {
        $errors.Add("[$pId] Field 'verifier' must be null in Phase 1")
      }

      if ($propNames -contains 'sources') {
        $srcs = @($row.sources)
        $st = if ($propNames -contains 'status') { [string]$row.status } else { '' }
        if ($st -eq 'researched' -and $srcs.Count -lt 1) {
          $errors.Add("[$pId] status='researched' requires at least 1 entry in 'sources'")
        }
        $sIdx = 0
        foreach ($s in $srcs) {
          $sIdx++
          if ($null -eq $s) {
            $errors.Add("[$pId] sources[$sIdx] is null")
            continue
          }
          $sProps = @($s.PSObject.Properties.Name)
          foreach ($sf in @('url', 'title', 'publisher', 'source_type', 'excerpt')) {
            if ($sProps -notcontains $sf -or [string]::IsNullOrWhiteSpace([string]$s.$sf)) {
              $errors.Add("[$pId] sources[$sIdx] missing/empty '$sf'")
            }
          }
          if ($sProps -contains 'url') {
            $u = [string]$s.url
            if ($u -notmatch '^https?://') {
              $errors.Add("[$pId] sources[$sIdx].url must start with http:// or https:// ('$u')")
            } else {
              foreach ($dom in $nonPrimaryDomains) {
                if ($u -match [regex]::Escape($dom)) {
                  $warnings.Add("[$pId] sources[$sIdx].url looks like a non-primary/news domain ('$dom'): verify DESIGN.md 6-1/6-2")
                  break
                }
              }
            }
          }
          if ($sProps -contains 'source_type') {
            $stype = [string]$s.source_type
            if (@('主張', '実態') -notcontains $stype) {
              $errors.Add("[$pId] sources[$sIdx].source_type ('$stype') must be '主張' or '実態'")
            }
          }
          if ($sProps -contains 'excerpt') {
            $ex = [string]$s.excerpt
            if ($ex.Length -gt 40) {
              $errors.Add("[$pId] sources[$sIdx].excerpt is $($ex.Length) chars (max 40 chars)")
            }
          }
        }
      }

      if ($null -ne $itemDef -and $itemDef.has_figures -and ($propNames -contains 'status') -and [string]$row.status -eq 'researched') {
        if ($propNames -notcontains 'figures' -or $null -eq $row.figures) {
          $errors.Add("[$pId] Item '$stem' has_figures=true and status='researched', so 'figures' object is required")
        } else {
          $fProps = @($row.figures.PSObject.Properties.Name)
          foreach ($ff in @('year', 'basis', 'unit', 'values')) {
            if ($fProps -notcontains $ff) {
              $errors.Add("[$pId] figures missing required field '$ff'")
            }
          }
        }
      }
    }

    foreach ($ep in $expectedPartyIds) {
      if (-not $seenParties.ContainsKey($ep)) {
        $errors.Add("Missing party '$ep' (all $($expectedPartyIds.Count) parties in data/parties.json are required)")
      }
    }
  }

  $totalErrors += $errors.Count
  $totalWarnings += $warnings.Count

  if ($errors.Count -eq 0) {
    Write-Output "[PASS] $($file.Name) (parties=$($expectedPartyIds.Count), warnings=$($warnings.Count))"
  } else {
    Write-Output "[FAIL] $($file.Name) (errors=$($errors.Count), warnings=$($warnings.Count))"
  }
  foreach ($e in $errors) { Write-Output "  ERROR: $e" }
  foreach ($w in $warnings) { Write-Output "  WARN : $w" }
}

if ($totalErrors -gt 0) {
  Write-Output "`nValidation FAILED: $totalErrors error(s), $totalWarnings warning(s)."
  exit 1
}

Write-Output "`nValidation PASSED: 0 errors, $totalWarnings warning(s)."
exit 0
