<#
.SYNOPSIS
  party-compare Phase 1 / Phase 2 データ検証スクリプト（ハーネス／ガードレール）

.DESCRIPTION
  data/cells/{項目ID}.json が DESIGN.md・data/parties.json・data/items.json の
  ルールを満たしているか機械チェックします。
  -CheckUrls を指定すると、sources[].url へ実際に HTTP アクセスしてリンク切れ（404等）
  および HTML 本文中の excerpt 一致も検証します（ハルシネーション・URL捏造防止）。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1 -ItemId P01 -CheckUrls
  powershell -ExecutionPolicy Bypass -File scripts/validate_cells.ps1 -CheckUrls
#>
[CmdletBinding()]
param(
  [string]$ItemId = "",
  [switch]$CheckUrls,
  [switch]$AllowVerified
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13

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

# DESIGN.md 6-2: 報道機関・Wikipedia・まとめサイト等は一次資料(sources)にしない
$forbiddenSourceDomains = @(
  'wikipedia.org',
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
  'tv-asahi.co.jp',
  'go2senkyo.com'
)

$urlCache = @{}

function Normalize-Text([string]$s) {
  if ([string]::IsNullOrEmpty($s)) { return "" }
  $t = $s -replace '&nbsp;', ' ' -replace '&amp;', '&' -replace '&lt;', '<' -replace '&gt;', '>' -replace '&quot;', '"'
  $t = [regex]::Replace($t, '\s+', '')
  return $t
}

function Fetch-UrlInfo([string]$url) {
  if ($urlCache.ContainsKey($url)) { return $urlCache[$url] }
  $info = @{ ok = $false; status = 0; isPdf = $false; text = ""; error = "" }
  try {
    if ($url -match '\.pdf(\?.*)?$') {
      try {
        $head = Invoke-WebRequest -Uri $url -Method Head -UseBasicParsing -TimeoutSec 15 -Headers @{'User-Agent' = 'Mozilla/5.0 (compatible; party-compare-validator/1.0)'}
        $info.ok = $true
        $info.status = [int]$head.StatusCode
        $info.isPdf = $true
        $urlCache[$url] = $info
        return $info
      } catch {
        # Fallback to GET if server disallows HEAD
      }
    }
    $res = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 15 -Headers @{'User-Agent' = 'Mozilla/5.0 (compatible; party-compare-validator/1.0)'}
    $info.ok = $true
    $info.status = [int]$res.StatusCode
    $ctype = [string]$res.Headers['Content-Type']
    if ($ctype -match 'application/pdf' -or $url -match '\.pdf(\?.*)?$') {
      $info.isPdf = $true
    } else {
      $bytes = $res.RawContentStream.ToArray()
      if ($bytes -and $bytes.Length -gt 0) {
        $enc = if ($ctype -match 'shift_jis|sjis|cp932') { [System.Text.Encoding]::GetEncoding('shift_jis') } else { [System.Text.Encoding]::UTF8 }
        $html = $enc.GetString($bytes)
      } else {
        $html = [string]$res.Content
      }
      $plain = [regex]::Replace($html, '<script[\s\S]*?</script>|<style[\s\S]*?</style>|<[^>]+>', ' ')
      $info.text = Normalize-Text $plain
    }
  } catch {
    $info.error = $_.Exception.Message
  }
  $urlCache[$url] = $info
  return $info
}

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
      $partyId = if ($propNames -contains 'party') { [string]$row.party } else { '<missing>' }

      foreach ($rf in $requiredFields) {
        if ($propNames -notcontains $rf) {
          $errors.Add("[$partyId] Missing required field: '$rf'")
        }
      }

      if ($partyId -ne '<missing>') {
        if ($expectedPartyIds -notcontains $partyId) {
          $errors.Add("[$partyId] Unknown party ID (not in data/parties.json)")
        }
        if ($seenParties.ContainsKey($partyId)) {
          $errors.Add("[$partyId] Duplicate entry for party")
        } else {
          $seenParties[$partyId] = $true
        }
      }

      if ($propNames -contains 'item' -and [string]$row.item -ne $stem) {
        $errors.Add("[$partyId] Field 'item' ('$($row.item)') does not match filename '$stem'")
      }

      $st = if ($propNames -contains 'status') { [string]$row.status } else { '' }
      if ($propNames -contains 'status') {
        if ($st -eq 'verified' -and -not $AllowVerified) {
          $errors.Add("[$partyId] status='verified' is forbidden in Phase 1/2 (human Phase 3 only)")
        } elseif ($allowedStatuses -notcontains $st) {
          $errors.Add("[$partyId] Invalid status '$st' (allowed: $($allowedStatuses -join ', '))")
        }
      }

      if ($null -ne $itemDef -and ($propNames -contains 'position_tag')) {
        $pt = [string]$row.position_tag
        $allowedTags = @($itemDef.position_tags)
        if ($allowedTags -notcontains $pt) {
          $errors.Add("[$partyId] Invalid position_tag '$pt' (allowed: $($allowedTags -join ' / '))")
        }
        if ($st -eq 'not_stated' -and $pt -notin @('明記なし', '該当データなし')) {
          $warnings.Add("[$partyId] status='not_stated' but position_tag='$pt' (usually '明記なし' or '該当データなし')")
        }
      }

      if ($propNames -contains 'summary') {
        $sum = [string]$row.summary
        if ([string]::IsNullOrWhiteSpace($sum)) {
          $errors.Add("[$partyId] Field 'summary' must not be empty")
        } elseif ($sum.Length -gt 100) {
          $warnings.Add("[$partyId] Field 'summary' is $($sum.Length) chars (target ~80 chars)")
        }
      }

      if ($propNames -contains 'checked_at') {
        $ca = [string]$row.checked_at
        if ($ca -notmatch '^\d{4}-\d{2}-\d{2}$') {
          $errors.Add("[$partyId] Field 'checked_at' ('$ca') must match YYYY-MM-DD")
        }
      }

      if ($propNames -contains 'researcher') {
        if ([string]::IsNullOrWhiteSpace([string]$row.researcher)) {
          $errors.Add("[$partyId] Field 'researcher' must not be empty")
        }
      }

      if ($propNames -contains 'verifier' -and $null -ne $row.verifier -and [string]::IsNullOrWhiteSpace([string]$row.verifier)) {
        $errors.Add("[$partyId] Field 'verifier' must be null or a non-empty verifier identifier")
      }

      if ($st -eq 'needs_check' -and ($propNames -contains 'notes') -and [string]::IsNullOrWhiteSpace([string]$row.notes)) {
        $errors.Add("[$partyId] status='needs_check' requires an explanation in 'notes'")
      }

      if ($propNames -contains 'sources') {
        $srcs = @($row.sources)
        if ($st -eq 'researched' -and $srcs.Count -lt 1) {
          $errors.Add("[$partyId] status='researched' requires at least 1 entry in 'sources'")
        }
        $sIdx = 0
        foreach ($s in $srcs) {
          $sIdx++
          if ($null -eq $s) {
            $errors.Add("[$partyId] sources[$sIdx] is null")
            continue
          }
          $sProps = @($s.PSObject.Properties.Name)
          foreach ($sf in @('url', 'title', 'publisher', 'source_type', 'excerpt')) {
            if ($sProps -notcontains $sf -or [string]::IsNullOrWhiteSpace([string]$s.$sf)) {
              $errors.Add("[$partyId] sources[$sIdx] missing/empty '$sf'")
            }
          }
          if ($sProps -contains 'url') {
            $u = [string]$s.url
            if ($u -notmatch '^https?://') {
              $errors.Add("[$partyId] sources[$sIdx].url must start with http:// or https:// ('$u')")
            } else {
              $uriHost = try { ([uri]$u).Host.ToLower() } catch { "" }
              foreach ($dom in $forbiddenSourceDomains) {
                if ($uriHost -eq $dom -or $uriHost.EndsWith(".$dom")) {
                  $errors.Add("[$partyId] sources[$sIdx].url uses non-primary domain '$dom' (DESIGN.md 6-2: move to notes with status='needs_check')")
                  break
                }
              }
              if ($CheckUrls) {
                $info = Fetch-UrlInfo $u
                if (-not $info.ok) {
                  $errors.Add("[$partyId] sources[$sIdx].url unreachable: $u ($($info.error))")
                } elseif (-not $info.isPdf -and ($sProps -contains 'excerpt') -and -not [string]::IsNullOrWhiteSpace([string]$s.excerpt)) {
                  $normEx = Normalize-Text ([string]$s.excerpt)
                  if ($info.text.Length -gt 200 -and $normEx.Length -ge 6 -and -not $info.text.Contains($normEx)) {
                    $warnings.Add("[$partyId] sources[$sIdx].excerpt not found verbatim in fetched HTML (check JS rendering or verify exact quote): '$($s.excerpt)'")
                  }
                }
              }
            }
          }
          if ($sProps -contains 'source_type') {
            $stype = [string]$s.source_type
            if (@('主張', '実態') -notcontains $stype) {
              $errors.Add("[$partyId] sources[$sIdx].source_type ('$stype') must be '主張' or '実態'")
            }
          }
          if ($sProps -contains 'excerpt') {
            $ex = [string]$s.excerpt
            if ($ex.Length -gt 40) {
              $errors.Add("[$partyId] sources[$sIdx].excerpt is $($ex.Length) chars (max 40 chars)")
            }
          }
          if ($sProps -contains 'published_at') {
            $pa = [string]$s.published_at
            if ($pa -match '^(20\d{2})' -and [int]$Matches[1] -le 2024) {
              $warnings.Add("[$partyId] sources[$sIdx].published_at='$pa' is 2+ years old (DESIGN.md 6-3: note in 'notes' and search newer source)")
            }
          }
        }
      }

      if ($null -ne $itemDef -and $itemDef.has_figures -and $st -eq 'researched') {
        if ($propNames -notcontains 'figures' -or $null -eq $row.figures) {
          $errors.Add("[$partyId] Item '$stem' has_figures=true and status='researched', so 'figures' object is required")
        } else {
          $fProps = @($row.figures.PSObject.Properties.Name)
          foreach ($ff in @('year', 'basis', 'unit', 'values')) {
            if ($fProps -notcontains $ff) {
              $errors.Add("[$partyId] figures missing required field '$ff'")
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
