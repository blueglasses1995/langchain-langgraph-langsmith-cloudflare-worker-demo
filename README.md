# LangChain + LangGraph + LangSmith on Cloudflare Workers ハンズオン

Cloudflare Workers上でLangChain、LangGraph、LangSmithを使用した本格的なAIアプリケーションを構築するための包括的なハンズオン教材です。

## 目次

1. [はじめに](#はじめに)
2. [前提知識](#前提知識)
3. [セットアップ](#セットアップ)
4. [アーキテクチャ概要](#アーキテクチャ概要)
5. [ハンズオン](#ハンズオン)
   - [Step 1: 基本的なWorkerの作成](#step-1-基本的なworkerの作成)
   - [Step 2: LangChainの統合](#step-2-langchainの統合)
   - [Step 3: LangGraphでの複雑なワークフロー](#step-3-langgraphでの複雑なワークフロー)
   - [Step 4: LangSmithでのモニタリング](#step-4-langsmithでのモニタリング)
6. [ベストプラクティス](#ベストプラクティス)
7. [トラブルシューティング](#トラブルシューティング)

## はじめに

このハンズオンでは、以下のことを学びます:

- Cloudflare Workersの基本とエッジコンピューティングの利点
- LangChainを使用したAIチェーンの構築
- LangGraphによる複雑なエージェントワークフローの実装
- LangSmithを使用した本番環境でのモニタリングとデバッグ
- エッジ環境特有のベストプラクティス

### なぜCloudflare Workersを使うのか？

- **超低レイテンシ**: 世界中のエッジロケーションで実行
- **スケーラビリティ**: 自動スケーリング、設定不要
- **コスト効率**: 実行時間のみ課金、アイドル時間なし
- **開発体験**: TypeScript/JavaScriptで記述可能

## 前提知識

- TypeScript/JavaScriptの基本的な知識
- 非同期プログラミング(async/await)の理解
- REST APIの基本
- LLM(Large Language Model)の基本概念

## セットアップ

### 1. 必要なツールのインストール

```bash
# Node.js (v18以上)をインストール
# https://nodejs.org/

# Wrangler CLIのインストール
npm install -g wrangler

# Cloudflareアカウントの認証
wrangler login
```

### 2. プロジェクトのセットアップ

```bash
# リポジトリのクローン
git clone <this-repository>
cd langchain-langgraph-langsmith-cloudflare-worker-demo

# 依存関係のインストール
npm install

# 環境変数の設定
cp .dev.vars.example .dev.vars
# .dev.vars ファイルを編集して、以下のAPIキーを設定:
# OPENAI_API_KEY=your-openai-api-key
# LANGSMITH_API_KEY=your-langsmith-api-key
# LANGSMITH_PROJECT=your-project-name
```

### 3. 開発サーバーの起動

```bash
npm run dev
```

## アーキテクチャ概要

```
┌─────────────────────────────────────────────────────────┐
│                    Cloudflare Edge                      │
│  ┌───────────────────────────────────────────────────┐  │
│  │              Cloudflare Worker                    │  │
│  │  ┌─────────────────────────────────────────────┐  │  │
│  │  │         Request Handler                     │  │  │
│  │  │  - CORS設定                                  │  │  │
│  │  │  - レート制限                                │  │  │
│  │  │  - エラーハンドリング                        │  │  │
│  │  └─────────────────┬───────────────────────────┘  │  │
│  │                    │                              │  │
│  │  ┌─────────────────▼───────────────────────────┐  │  │
│  │  │         LangChain Chains                    │  │  │
│  │  │  - プロンプトテンプレート                    │  │  │
│  │  │  - チェーンの組み立て                        │  │  │
│  │  └─────────────────┬───────────────────────────┘  │  │
│  │                    │                              │  │
│  │  ┌─────────────────▼───────────────────────────┐  │  │
│  │  │         LangGraph Workflows                 │  │  │
│  │  │  - ステートマシン                            │  │  │
│  │  │  - 複雑な分岐処理                            │  │  │
│  │  │  - エージェント実装                          │  │  │
│  │  └─────────────────┬───────────────────────────┘  │  │
│  │                    │                              │  │
│  └────────────────────┼──────────────────────────────┘  │
└─────────────────────┼──────────────────────────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
    ┌────▼───┐   ┌───▼────┐   ┌──▼──────┐
    │ OpenAI │   │  KV    │   │LangSmith│
    │  API   │   │ Cache  │   │Monitor  │
    └────────┘   └────────┘   └─────────┘
```

## ハンズオン

### Step 1: 基本的なWorkerの作成

まず、シンプルなCloudflare Workerを作成し、基本的なリクエスト処理を実装します。

**学習ポイント:**
- Cloudflare Workersの基本構造
- 環境変数の扱い方
- エラーハンドリング
- CORS設定

実装: `src/step1-basic-worker.ts`

### Step 2: LangChainの統合

LangChainを統合し、基本的なプロンプトチェーンを実装します。

**学習ポイント:**
- LangChainのプロンプトテンプレート
- チェーンの構築と実行
- ストリーミングレスポンス
- キャッシング戦略

実装: `src/step2-langchain-integration.ts`

### Step 3: LangGraphでの複雑なワークフロー

LangGraphを使用して、複雑なエージェントワークフローを構築します。

**学習ポイント:**
- LangGraphのステートマシン
- ノードとエッジの定義
- 条件分岐とループ
- マルチエージェントシステム

実装: `src/step3-langgraph-workflow.ts`

### Step 4: LangSmithでのモニタリング

LangSmithを統合して、本番環境でのモニタリングとデバッグを実装します。

**学習ポイント:**
- LangSmithのトレーシング
- パフォーマンスメトリクス
- エラートラッキング
- A/Bテスト

実装: `src/step4-langsmith-monitoring.ts`

## ベストプラクティス

詳細は [BEST_PRACTICES.md](./docs/BEST_PRACTICES.md) を参照してください。

### 1. パフォーマンス最適化

- **CPU時間制限**: Cloudflare Workersは50ms/100msのCPU時間制限があります
- **キャッシング**: KVストアを使用してLLMレスポンスをキャッシュ
- **ストリーミング**: 大きなレスポンスはストリーミングで返す
- **バッチ処理**: 可能な限りリクエストをバッチ化

### 2. セキュリティ

- **APIキーの保護**: 環境変数を使用し、決してハードコードしない
- **レート制限**: 悪用を防ぐためのレート制限実装
- **入力検証**: すべてのユーザー入力を検証
- **CORS設定**: 適切なCORSヘッダーを設定

### 3. エラーハンドリング

- **グレースフルデグラデーション**: エラー時のフォールバック処理
- **詳細なログ**: LangSmithでエラーを追跡
- **ユーザーフレンドリーなエラーメッセージ**: 技術的詳細を隠す
- **リトライロジック**: 一時的なエラーに対するリトライ

### 4. 型安全性

- **Zodスキーマ**: ランタイム型検証
- **TypeScript**: コンパイル時の型チェック
- **厳格な設定**: `strict: true` を使用

### 5. テスト

- **ユニットテスト**: 個別の関数をテスト
- **統合テスト**: エンドツーエンドのフローをテスト
- **モックの使用**: 外部APIの呼び出しをモック化

## プロジェクト構成

```
.
├── src/
│   ├── index.ts                    # メインエントリーポイント
│   ├── step1-basic-worker.ts       # Step 1: 基本的なWorker
│   ├── step2-langchain-integration.ts  # Step 2: LangChain統合
│   ├── step3-langgraph-workflow.ts     # Step 3: LangGraph
│   ├── step4-langsmith-monitoring.ts   # Step 4: LangSmith
│   ├── lib/
│   │   ├── chains/                 # LangChainチェーン定義
│   │   ├── graphs/                 # LangGraphグラフ定義
│   │   ├── prompts/                # プロンプトテンプレート
│   │   └── utils/                  # ユーティリティ関数
│   └── types/                      # 型定義
├── tests/                          # テストファイル
├── docs/                           # ドキュメント
│   ├── BEST_PRACTICES.md          # ベストプラクティス
│   ├── ARCHITECTURE.md            # アーキテクチャ詳細
│   └── DEPLOYMENT.md              # デプロイメントガイド
├── package.json
├── tsconfig.json
├── wrangler.toml
└── README.md
```

## デプロイ

```bash
# 本番環境へのデプロイ
npm run deploy

# または特定の環境へ
wrangler deploy --env production
```

デプロイの詳細は [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) を参照してください。

## トラブルシューティング

### よくある問題

#### CPU時間超過エラー

```
Error: CPU time limit exceeded
```

**解決策:**
- 処理を分割してストリーミングを使用
- キャッシングを活用
- 不要な処理を削減

#### モジュールサイズエラー

```
Error: Script size exceeds limit
```

**解決策:**
- 不要な依存関係を削除
- 動的インポートを使用
- コードスプリッティング

## リソース

- [Cloudflare Workers ドキュメント](https://developers.cloudflare.com/workers/)
- [LangChain ドキュメント](https://js.langchain.com/)
- [LangGraph ドキュメント](https://langchain-ai.github.io/langgraphjs/)
- [LangSmith ドキュメント](https://docs.smith.langchain.com/)

## ライセンス

MIT

## コントリビューション

プルリクエストを歓迎します！大きな変更の場合は、まずissueを開いて変更内容を議論してください。
