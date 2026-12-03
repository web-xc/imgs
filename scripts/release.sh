#!/usr/bin/env bash
# 一键发版（Git Bash / macOS / Linux）
#   用法： bash scripts/release.sh [patch|minor|major] ["提交说明"]
#   例：  bash scripts/release.sh patch "新增三张封面图"
#   做三件事：提交改动 → 自动升版本号 → 推送（推送后 GitHub Actions 自动发布到 npm）
set -euo pipefail

cd "$(dirname "$0")/.."

LEVEL="${1:-patch}"
MSG="${2:-}"

case "$LEVEL" in
  patch|minor|major) ;;
  *) echo "参数只能是 patch / minor / major，收到：$LEVEL"; exit 1 ;;
esac

# ---------- 1. 提交本地改动 ----------
if [ -n "$(git status --porcelain)" ]; then
  if [ -z "$MSG" ]; then MSG="更新资源 $(date '+%Y-%m-%d %H:%M')"; fi
  git add -A
  git commit -m "$MSG"
  echo "[1/3] 已提交：$MSG"
else
  echo "[1/3] 工作区干净，跳过提交"
fi

# ---------- 2. 升版本号 ----------
# 以 npm 线上 latest 为基准，避免本地版本落后导致「版本已存在」而发不出去
NAME=$(node -p 'require("./package.json").name')
CURRENT=$(node -p 'require("./package.json").version')
LATEST=$(npm view "$NAME" version 2>/dev/null || echo "0.0.0")

BASE="$LATEST"
BIGGER=$(printf "%s\n%s\n" "$CURRENT" "$LATEST" | sort -V | tail -1)
if [ "$CURRENT" != "$LATEST" ] && [ "$BIGGER" = "$CURRENT" ]; then
  BASE="$CURRENT"
fi

NEW=$(echo "$BASE" | awk -F. -v lv="$LEVEL" '{
  if (lv == "major")      printf "%d.0.0\n", $1 + 1
  else if (lv == "minor") printf "%d.%d.0\n", $1, $2 + 1
  else                    printf "%d.%d.%d\n", $1, $2, $3 + 1
}')

node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('package.json', 'utf8'));
p.version = '$NEW';
fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');
"
git add package.json
git commit -m "chore: release v$NEW"
echo "[2/3] 版本号：$CURRENT → $NEW（线上最新为 $LATEST）"

# ---------- 3. 推送 ----------
git push origin HEAD
REPO=$(git remote get-url origin | sed -E 's#.*github\.com[:/]##; s#\.git$##')
echo "[3/3] 已推送。查看自动发布结果："
echo "      https://github.com/$REPO/actions"
echo "      发布完成后验证：npm view $NAME version"
