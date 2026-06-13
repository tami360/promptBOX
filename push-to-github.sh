#!/bin/bash
set -e

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
REMOTE="https://github.com/tami360/promptBOX.git"

echo "📁 作業ディレクトリ: $REPO_DIR"
cd "$REPO_DIR"

# 壊れた .git があれば削除して作り直す
if [ -d ".git" ]; then
  echo "🗑  既存の .git を削除..."
  rm -rf .git
fi

echo "🔧 git init..."
git init
git checkout -b main

echo "📦 ファイルを追加..."
git add .

echo "✍️  コミット..."
git config user.email "u.s.s.enterprise360@gmail.com"
git config user.name "tami360"
git commit -m "initial commit: prompt-vault app

- Electron 28 + React 18 + TypeScript 5 + Vite
- better-sqlite3 でローカル保存 (WAL モード)
- 左サイドバー / 中央一覧 / 右詳細の 3 ペイン UI
- SNS URL 正規化 (X / YouTube / TikTok / Instagram)
- YouTube / TikTok インライン埋め込みプレビュー
- ローカル画像・動画添付 (media:// カスタムプロトコル)
- タグ・モデル絞り込み / フルテキスト検索
- JSON エクスポート
- contextIsolation + sandbox + path traversal 対策"

echo "🔗 リモートを追加..."
git remote add origin "$REMOTE"

echo "🚀 プッシュ中..."
git push -u origin main

echo ""
echo "✅ https://github.com/tami360/promptBOX に正常にプッシュしました！"
