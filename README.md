# 編集部 進捗管理アプリ

地方ローカル情報誌の編集チーム向け、ガントチャート型の案件進捗管理 Web アプリ。

「打ち合わせ」「取材」「インタビュー」「物撮り」「修正確認」「入稿」などの工程を、案件ごとに日単位で管理できます。

## 技術スタック

- **Frontend**: React 18 + Vite + TypeScript
- **Styling**: Tailwind CSS（ダークモード対応）
- **Database / Auth**: Supabase（PostgreSQL + Auth + RLS）
- **状態管理**: Zustand
- **ルーティング**: React Router v6
- **日付処理**: date-fns

## 画面構成

| 画面 | パス | 概要 |
| --- | --- | --- |
| ログイン | `/login` | Email/Password。デモアカウントワンクリックログイン付き |
| ダッシュボード | `/` | 今週の工程、サマリー、直近の締め切り |
| ガントチャート | `/gantt` | 縦軸=案件、横軸=日付（前後1ヶ月）。今日ハイライト、期限切れ色分け |
| 案件詳細 | `/projects/:id` | 案件編集、工程の追加・編集・削除、完了トグル |

## セットアップ手順

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Supabase プロジェクトを準備

1. [Supabase](https://supabase.com/) で新規プロジェクトを作成
2. **SQL Editor** で `supabase/schema.sql` を実行（テーブル + RLS）
3. **Authentication > Users** から「Add user」で以下を作成
   - Email: `demo@example.com`
   - Password: `demo1234`
   - **Auto Confirm User** にチェックを入れる

### 3. 環境変数を設定

`.env.example` を参考に `.env` を作成:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# シードスクリプトを使う場合のみ
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Supabase ダッシュボード > **Settings > API** から取得できます。

### 4. デモデータを投入

**方法A: SQL を直接実行（推奨）**

Supabase **SQL Editor** で `supabase/seed.sql` を実行。

**方法B: TypeScript スクリプト**

```bash
npm run seed
```

> Service Role キーが必要です。RLS をバイパスして書き込むため、開発環境のみで使用してください。

### 5. 開発サーバーを起動

```bash
npm run dev
```

[http://localhost:5173](http://localhost:5173) でアクセスできます。

## デモアカウント

| | |
| --- | --- |
| Email | `demo@example.com` |
| Password | `demo1234` |

ログイン画面の「デモアカウントでログイン」ボタンでワンクリックログインも可能です。

## 主な機能

### ガントチャート
- 前月1日〜翌月末（3ヶ月分）の日付を横軸表示
- 「前月」「今月」「翌月」ボタンでスクロール
- セルクリックで工程追加
- 工程バッジは案件カラーで表示、状態に応じて色分け
  - 通常: 案件カラー
  - 当日: 黄色
  - 期限切れ（未完了）: 赤
  - 完了: 緑
- 今日の列をハイライト
- ステータスフィルタ（進行中・完了・保留）

### 案件詳細
- 案件情報の編集・削除
- 工程の追加・編集・削除
- チェックボックスで完了/未着手をワンクリック切替
- 進捗バー表示（完了 / 全工程）

### ダッシュボード
- サマリーカード（進行中の案件数、未完了工程、本日の工程、期限切れ）
- 今週の工程一覧（月曜〜日曜）
- 直近14日以内の締め切り

### 共通
- 日本語UI
- ライト/ダークモード切替（永続化）
- レスポンシブ（モバイルメニュー対応）
- 削除前に確認ダイアログ
- フォームバリデーション
- トースト通知

## セキュリティ

- すべてのテーブルで RLS を有効化
- 認証済みユーザーのみが全データの参照・編集可能（編集部内共有モデル）
- 未認証ユーザーはアクセス不可（自動的にログイン画面へリダイレクト）
- Service Role キーはフロントエンドに含めない（シードスクリプトのみ）

## Vercel へのデプロイ

このリポジトリはそのまま Vercel にデプロイできます。

1. Vercel にプロジェクトをインポート
2. **Environment Variables** に以下を設定:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. ビルド設定（`vercel.json` で自動設定済み）:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Framework: Vite

## ディレクトリ構成

```
gantt-app/
├── public/
├── scripts/
│   └── seed.ts                # デモデータ投入スクリプト
├── src/
│   ├── components/            # UI コンポーネント
│   ├── pages/                 # ページ（Login, Dashboard, Gantt, ProjectDetail）
│   ├── store/                 # Zustand ストア
│   ├── lib/                   # Supabase クライアント
│   ├── types/                 # 型定義
│   ├── utils/                 # ユーティリティ（日付など）
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── schema.sql             # テーブル + RLS
│   └── seed.sql               # デモデータ
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

## ライセンス

ポートフォリオ目的のサンプルアプリケーションです。
