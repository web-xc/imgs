# 一键发版（Windows PowerShell）
#   用法： .\scripts\release.ps1            # 默认 patch
#          .\scripts\release.ps1 minor "新增封面"
#   做三件事：提交改动 → 自动升版本号 → 推送（推送后 GitHub Actions 自动发布到 npm）

param(
    [ValidateSet("patch", "minor", "major")]
    [string]$Level = "patch",
    [string]$Message = ""
)

$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

if (-not $Message) { $Message = "更新资源 " + (Get-Date -Format "yyyy-MM-dd HH:mm") }

# ---------- 1. 提交本地改动 ----------
$dirty = git status --porcelain
if ($dirty) {
    git add -A
    git commit -m $Message
    Write-Host "[1/3] 已提交：$Message"
} else {
    Write-Host "[1/3] 工作区干净，跳过提交"
}

# ---------- 2. 升版本号 ----------
$name = (Get-Content package.json -Raw | ConvertFrom-Json).name
$current = (Get-Content package.json -Raw | ConvertFrom-Json).version
$latest = (npm view $name version 2>$null)
if (-not $latest) { $latest = "0.0.0" }

function Compare-Ver([string]$a, [string]$b) {
    $pa = $a.Split(".") | ForEach-Object { [int]$_ }
    $pb = $b.Split(".") | ForEach-Object { [int]$_ }
    for ($i = 0; $i -lt 3; $i++) {
        if ($pa[$i] -gt $pb[$i]) { return 1 }
        if ($pa[$i] -lt $pb[$i]) { return -1 }
    }
    return 0
}

$base = $latest
if ((Compare-Ver $current $latest) -eq 1) { $base = $current }

$p = $base.Split(".") | ForEach-Object { [int]$_ }
switch ($Level) {
    "major" { $new = "$($p[0] + 1).0.0" }
    "minor" { $new = "$($p[0]).$($p[1] + 1).0" }
    default { $new = "$($p[0]).$($p[1]).$($p[2] + 1)" }
}

$json = Get-Content package.json -Raw | ConvertFrom-Json
$json.version = $new
$json | ConvertTo-Json -Depth 20 | Set-Content package.json -Encoding utf8
git add package.json
git commit -m "chore: release v$new"
Write-Host "[2/3] 版本号：$current -> $new（线上最新为 $latest）"

# ---------- 3. 推送 ----------
git push origin HEAD
$repo = (git remote get-url origin) -replace '.*github\.com[:/]', '' -replace '\.git$', ''
Write-Host "[3/3] 已推送。查看自动发布结果："
Write-Host "      https://github.com/$repo/actions"
Write-Host "      发布完成后验证：npm view $name version"
