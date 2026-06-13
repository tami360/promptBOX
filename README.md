# Prompt Vault

AI画像・動画生成で使ったプロンプトを、参考SNS投稿URLと一緒に保存・検索・分類できるローカルデスクトップアプリです。

## スクリーンショット

```
┌──────────────┬──────────────────┬──────────────────────────────┐
│  サイドバー  │   プロンプト一覧  │        詳細ビュー             │
│              │                  │                              │
│  [新規作成]  │  [検索バー]       │  タイトル / モデル           │
│  ─────────── │  ────────────     │  ─────────────────────────── │
│  すべて      │  Card 1          │  [SNSプレビュー]             │
│  お気に入り  │  Card 2          │  プロンプト                  │
│  アーカイブ  │  Card 3          │  ネガティブプロンプト        │
│  ─────────── │  ...             │  タグ / 分析 / メモ          │
│  タグ一覧    │                  │  添付ファイル                │
│  モデル一覧  │                  │                              │
└──────────────┴──────────────────┴──────────────────────────────┘
```

---

## セットアップ

### 必要なもの

| ツール | バージョン | 備考 |
|--------|------------|------|
| Node.js | 18以上 | [nodejs.org](https://nodejs.org) |
| Python  | 3.x      | better-sqlite3のビルドに必要 |
| macOS   | Xcode Command Line Tools (`xcode-select --install`) |
| Windows | Visual Studio Build Tools (node-gyp用) |
| Linux   | `build-essential`, `python3` |

### インストールと起動

```bash
# クローン or ダウンロード
cd prompt-vault

# 依存関係のインストール（postinstallでbetter-sqlite3を自動リビルド）
npm install

# 開発モードで起動
npm run dev
```

### ビルド・型チェック・Lint

```bash
# TypeScriptの型チェック
npm run typecheck

# Lint
npm run lint

# プロダクションビルド
npm run build

# パッケージング（配布用）
npm run package
```

---

## データ保存先

プロンプトデータとメディアファイルはすべてOSのアプリデータフォルダに保存されます。

| OS | パス |
|----|------|
| macOS | `~/Library/Application Support/Prompt Vault/` |
| Windows | `%APPDATA%\Prompt Vault\` |
| Linux | `~/.config/Prompt Vault/` |

### フォルダ構成

```
Prompt Vault/
├── prompts.db        ← SQLiteデータベース（全プロンプト）
└── media/
    ├── xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.jpg
    └── xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.mp4
```

---

## バックアップ方法

### 手動バックアップ

1. アプリを終了する
2. 上記のデータフォルダをまるごとコピーする

```bash
# macOS の例
cp -r ~/Library/Application\ Support/Prompt\ Vault/ ~/Desktop/prompt-vault-backup-$(date +%Y%m%d)/
```

### 自動バックアップ（macOS）

```bash
# crontabで毎日午前2時にバックアップ
crontab -e
# 以下を追加:
0 2 * * * cp -r ~/Library/Application\ Support/Prompt\ Vault/ ~/Documents/prompt-vault-backups/$(date +\%Y\%m\%d)/
```

### データの復元

1. アプリを終了する
2. バックアップしたフォルダの内容をデータフォルダに上書きコピーする
3. アプリを起動する

---

## 機能一覧

### プロンプト管理

| 機能 | 説明 |
|------|------|
| 新規作成 | サイドバーの「新規プロンプト」ボタン or `Ctrl/Cmd+N` |
| 編集 | 詳細ビューの編集アイコン |
| 削除 | 詳細ビューのゴミ箱アイコン（確認ダイアログあり）|
| アーカイブ | 詳細ビューのアーカイブアイコン（削除せず非表示） |
| 復元 | アーカイブビューで復元アイコン |
| お気に入り | 詳細ビューのスターアイコン |

### 検索・フィルター

| 機能 | 説明 |
|------|------|
| フルテキスト検索 | タイトル・プロンプト・メモ・モデルを横断検索 |
| タグ絞り込み | サイドバーのタグ一覧から複数選択可能 |
| モデル絞り込み | サイドバーのモデル一覧から選択 |
| お気に入り | サイドバーの「お気に入り」 |
| アーカイブ表示 | サイドバーの「アーカイブ」 |

### SNSプレビュー

| SNS | プレビュー |
|-----|-----------|
| YouTube | アプリ内でインライン再生 |
| TikTok | アプリ内でインライン表示 |
| X (Twitter) | リンクカード（外部ブラウザで開く） |
| Instagram | リンクカード（外部ブラウザで開く） |

URLは自動的に正規化されます（`youtu.be/xxx` → `youtube.com/watch?v=xxx` など）。

### 保存項目

- タイトル、参照SNS URL（正規化済み）、SNS種別
- プロンプト、ネガティブプロンプト
- 使用モデル（プリセット: Seedance, Vidu, Kling, Sora, Veo, Runway, Luma, Pika, Midjourney, Niji, GPT Image）
- タグ（テンプレートから選択可）
- メモ、成功理由、失敗点、再現Tips
- お気に入り、アーカイブ
- ローカル画像/動画の添付

### エクスポート

サイドバー下部の「JSONエクスポート」で全プロンプトをJSONファイルに書き出せます。

---

## セキュリティ

- `nodeIntegration: false` / `contextIsolation: true` / `sandbox: true`
- RendererはIPCチャンネル経由でのみMainプロセスにアクセス
- ローカルメディアは `media://` カスタムプロトコル経由（パストラバーサル対策済み）
- 外部URLは許可ドメインのみ `shell.openExternal` で開く
- SNS埋め込みiframeにはホワイトリスト制限を適用

---

## 技術スタック

- **Electron 28** + **electron-vite 2**
- **React 18** + **TypeScript 5**
- **better-sqlite3** (WALモード)
- **Zustand** (状態管理)
- **Tailwind CSS** (ダークテーマ)
- **lucide-react** (アイコン)
