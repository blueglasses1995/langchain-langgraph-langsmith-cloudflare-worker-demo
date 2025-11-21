# デプロイメントガイド

このガイドでは、LangChain Cloudflare Workersアプリケーションを本番環境にデプロイする手順を説明します。

## 目次

1. [事前準備](#事前準備)
2. [環境変数の設定](#環境変数の設定)
3. [ローカルテスト](#ローカルテスト)
4. [ステージング環境へのデプロイ](#ステージング環境へのデプロイ)
5. [本番環境へのデプロイ](#本番環境へのデプロイ)
6. [カスタムドメインの設定](#カスタムドメインの設定)
7. [モニタリングの設定](#モニタリングの設定)
8. [トラブルシューティング](#トラブルシューティング)

## 事前準備

### 1. Cloudflareアカウントの作成

1. [Cloudflare](https://dash.cloudflare.com/sign-up)でアカウントを作成
2. Workers & Pagesセクションにアクセス

### 2. Wrangler CLIのインストールと認証

```bash
# Wranglerのインストール
npm install -g wrangler

# Cloudflareアカウントにログイン
wrangler login
```

### 3. プロジェクトのクローンとセットアップ

```bash
git clone <repository-url>
cd langchain-langgraph-langsmith-cloudflare-worker-demo
npm install
```

## 環境変数の設定

### 開発環境

```bash
# .dev.vars.example を .dev.vars にコピー
cp .dev.vars.example .dev.vars

# エディタで .dev.vars を開き、実際の値を設定
nano .dev.vars
```

### 本番環境

Wrangler Secretsを使用してセキュアに環境変数を設定:

```bash
# OpenAI API Keyの設定
echo "sk-proj-your-api-key" | wrangler secret put OPENAI_API_KEY

# LangSmith API Keyの設定（オプション）
echo "ls__your-api-key" | wrangler secret put LANGSMITH_API_KEY

# LangSmith Projectの設定（オプション）
echo "your-project-name" | wrangler secret put LANGSMITH_PROJECT
```

環境固有の変数は`wrangler.toml`で設定:

```toml
[env.production]
vars = { ENVIRONMENT = "production" }
```

## ローカルテスト

デプロイ前にローカルでテスト:

```bash
# 開発サーバーの起動
npm run dev

# 別のターミナルでテスト
curl http://localhost:8787/health

# チャットAPIのテスト
curl -X POST http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello, AI!"}'
```

### 型チェックとLint

```bash
# 型チェック
npm run type-check

# Lint
npm run lint

# フォーマット
npm run format
```

### テストの実行

```bash
# すべてのテスト
npm test

# カバレッジ付き
npm run test:coverage
```

## ステージング環境へのデプロイ

### 1. wrangler.tomlの設定

```toml
# ステージング環境の設定を追加
[env.staging]
name = "langchain-workers-staging"
vars = { ENVIRONMENT = "staging" }

# KVネームスペースの作成と設定（オプション）
[[env.staging.kv_namespaces]]
binding = "CACHE"
id = "your-staging-kv-namespace-id"
```

### 2. KVネームスペースの作成

```bash
# ステージング用KVネームスペースの作成
wrangler kv:namespace create "CACHE" --env staging

# 出力されたIDをwrangler.tomlに追加
```

### 3. デプロイ

```bash
# ステージング環境にデプロイ
wrangler deploy --env staging

# デプロイ後のURL確認
# https://langchain-workers-staging.your-subdomain.workers.dev
```

### 4. ステージングテスト

```bash
STAGING_URL="https://langchain-workers-staging.your-subdomain.workers.dev"

# ヘルスチェック
curl $STAGING_URL/health

# 機能テスト
curl -X POST $STAGING_URL/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "ステージングテスト"}'
```

## 本番環境へのデプロイ

### 1. 本番環境の設定

```toml
[env.production]
name = "langchain-workers-prod"
vars = { ENVIRONMENT = "production" }

# 本番用KVネームスペース
[[env.production.kv_namespaces]]
binding = "CACHE"
id = "your-production-kv-namespace-id"

# CPU時間制限（有料プランの場合）
[env.production.limits]
cpu_ms = 100
```

### 2. 本番用Secretsの設定

```bash
# 本番環境のSecrets設定
wrangler secret put OPENAI_API_KEY --env production
wrangler secret put LANGSMITH_API_KEY --env production
wrangler secret put LANGSMITH_PROJECT --env production
```

### 3. デプロイ前チェックリスト

- [ ] すべてのテストがパス
- [ ] ステージング環境で動作確認済み
- [ ] 環境変数（Secrets）が正しく設定されている
- [ ] `wrangler.toml`の設定が正しい
- [ ] LangSmithプロジェクトが作成されている
- [ ] レート制限が設定されている
- [ ] エラーハンドリングが実装されている

### 4. 本番デプロイ

```bash
# 本番環境にデプロイ
wrangler deploy --env production

# デプロイ確認
wrangler deployments list --env production
```

### 5. 本番環境の動作確認

```bash
PROD_URL="https://langchain-workers-prod.your-subdomain.workers.dev"

# 基本的な動作確認
curl $PROD_URL/health

# 詳細なテスト
curl -X POST $PROD_URL/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "本番環境テスト",
    "workflowType": "simple",
    "includeMetrics": true
  }'
```

## カスタムドメインの設定

### 1. Cloudflareにドメインを追加

1. Cloudflareダッシュボードにログイン
2. ドメインを追加
3. ネームサーバーを変更

### 2. Workerにカスタムドメインを紐付け

```bash
# wrangler.tomlに追加
[env.production]
routes = [
  { pattern = "api.yourdomain.com/*", custom_domain = true }
]
```

または、Cloudflareダッシュボードから:

1. Workers & Pages > your-worker
2. Triggers > Custom Domains
3. "Add Custom Domain"をクリック

### 3. 動作確認

```bash
curl https://api.yourdomain.com/health
```

## モニタリングの設定

### 1. LangSmithダッシュボード

1. [LangSmith](https://smith.langchain.com/)にログイン
2. プロジェクトを作成
3. API Keyを取得
4. Secretsとして設定（前述）

### 2. Cloudflare Analytics

Cloudflareダッシュボードで以下を確認:
- リクエスト数
- エラー率
- レスポンスタイム
- データ転送量

### 3. アラートの設定

```bash
# Cloudflare Workersのログストリームを監視
wrangler tail --env production

# エラーのフィルタリング
wrangler tail --env production --format json | grep -i error
```

### 4. LangSmithでのモニタリング

LangSmithダッシュボードで確認:
- トレース情報
- レイテンシ
- トークン使用量
- エラー率
- ユーザーフィードバック

## ロールバック

問題が発生した場合の対処:

### 1. 以前のデプロイメントにロールバック

```bash
# デプロイメント履歴の確認
wrangler deployments list --env production

# 特定のバージョンにロールバック
wrangler rollback --env production --version-id <version-id>
```

### 2. 緊急時のWorker無効化

Cloudflareダッシュボードから:
1. Workers & Pages > your-worker
2. Settings > Delete Worker

## CI/CDパイプライン

GitHub Actionsを使用した自動デプロイの例:

```yaml
# .github/workflows/deploy.yml
name: Deploy to Cloudflare Workers

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Type check
        run: npm run type-check

      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          environment: 'production'
```

## トラブルシューティング

### デプロイエラー

```bash
# エラー: Authentication error
# 解決策: 再ログイン
wrangler login

# エラー: Script size exceeds limit
# 解決策: 不要な依存関係を削除、コードスプリッティング
npm run build

# エラー: CPU time limit exceeded
# 解決策: ストリーミングレスポンスの使用、処理の最適化
```

### ランタイムエラー

```bash
# ログの確認
wrangler tail --env production

# 特定のエラーを検索
wrangler tail --env production --format json | jq '.[] | select(.level == "error")'
```

### パフォーマンス問題

1. LangSmithでボトルネックを特定
2. キャッシングの設定を確認
3. プロンプトの最適化
4. モデルの変更（gpt-4o-mini等）

## まとめ

デプロイの基本的な流れ:

1. ローカルでテスト
2. ステージング環境にデプロイ
3. 動作確認
4. 本番環境にデプロイ
5. モニタリング
6. 必要に応じて最適化

継続的なモニタリングと改善が重要です！
