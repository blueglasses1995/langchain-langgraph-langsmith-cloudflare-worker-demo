# アーキテクチャドキュメント

このドキュメントでは、LangChain Cloudflare Workersアプリケーションのアーキテクチャについて詳しく説明します。

## システム概要

このアプリケーションは、Cloudflare Workers上で動作するサーバーレスAIアプリケーションです。LangChain、LangGraph、LangSmithを組み合わせて、高度なAI機能を提供します。

## アーキテクチャ図

```
┌─────────────────────────────────────────────────────────────┐
│                         Client                               │
│                    (Browser/App)                             │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Cloudflare Edge Network                         │
│  ┌─────────────────────────────────────────────────────┐    │
│  │          Cloudflare Worker (JavaScript/TS)          │    │
│  │                                                      │    │
│  │  ┌────────────────────────────────────────────┐    │    │
│  │  │         Request Handler Layer              │    │    │
│  │  │  - CORS処理                                 │    │    │
│  │  │  - 認証・認可                               │    │    │
│  │  │  - レート制限                               │    │    │
│  │  │  - 入力検証                                 │    │    │
│  │  └──────────────┬─────────────────────────────┘    │    │
│  │                 │                                   │    │
│  │  ┌──────────────▼─────────────────────────────┐    │    │
│  │  │         Business Logic Layer              │    │    │
│  │  │                                           │    │    │
│  │  │  ┌──────────────────────────────────┐    │    │    │
│  │  │  │   LangChain Integration          │    │    │    │
│  │  │  │  - プロンプト管理                 │    │    │    │
│  │  │  │  - チェーン構築                   │    │    │    │
│  │  │  │  - モデル管理                     │    │    │    │
│  │  │  └──────────────────────────────────┘    │    │    │
│  │  │                                           │    │    │
│  │  │  ┌──────────────────────────────────┐    │    │    │
│  │  │  │   LangGraph Workflows            │    │    │    │
│  │  │  │  - ステートマシン                 │    │    │    │
│  │  │  │  - エージェント                   │    │    │    │
│  │  │  │  - ワークフロー管理               │    │    │    │
│  │  │  └──────────────────────────────────┘    │    │    │
│  │  │                                           │    │    │
│  │  │  ┌──────────────────────────────────┐    │    │    │
│  │  │  │   LangSmith Monitoring           │    │    │    │
│  │  │  │  - トレーシング                   │    │    │    │
│  │  │  │  - メトリクス収集                 │    │    │    │
│  │  │  │  - エラートラッキング             │    │    │    │
│  │  │  └──────────────────────────────────┘    │    │    │
│  │  └───────────────────────────────────────────┘    │    │
│  │                                                      │    │
│  │  ┌────────────────────────────────────────────┐    │    │
│  │  │         Data Access Layer                  │    │    │
│  │  │  - KVストア                                │    │    │
│  │  │  - キャッシュ管理                          │    │    │
│  │  └────────────────────────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────┘    │
└────────────────┬────────────┬────────────┬───────────────────┘
                 │            │            │
        ┌────────▼─┐   ┌──────▼──┐   ┌────▼─────┐
        │ OpenAI   │   │   KV    │   │LangSmith │
        │   API    │   │ Storage │   │ Platform │
        └──────────┘   └─────────┘   └──────────┘
```

## レイヤー構成

### 1. Request Handler Layer

**責任:**
- HTTPリクエストの受信と処理
- CORS設定
- 認証・認可
- レート制限
- 入力検証

**主要コンポーネント:**
- `cors.ts`: CORS処理
- `validation.ts`: 入力検証
- `error-handler.ts`: エラーハンドリング

**処理フロー:**
```typescript
Request → CORS Check → Rate Limit → Validation → Business Logic
```

### 2. Business Logic Layer

**責任:**
- ビジネスロジックの実装
- LangChainチェーンの構築と実行
- LangGraphワークフローの管理
- LangSmithによるモニタリング

**主要コンポーネント:**

#### LangChain Integration
- `chains/simple-chain.ts`: 基本的なチェーン
- `prompts/templates.ts`: プロンプトテンプレート

#### LangGraph Workflows
- `graphs/research-agent.ts`: リサーチエージェント
- `graphs/multi-agent.ts`: マルチエージェントシステム

#### LangSmith Monitoring
- `monitoring/langsmith.ts`: モニタリング統合

### 3. Data Access Layer

**責任:**
- データの永続化
- キャッシング
- 外部APIとの通信

**主要コンポーネント:**
- `cache.ts`: キャッシュ管理
- KVストアへのアクセス

## データフロー

### 基本的なチャットフロー

```
1. クライアント → Worker
   POST /api/chat
   {
     "message": "こんにちは",
     "model": "gpt-4o-mini"
   }

2. Worker → 検証
   - CORSチェック
   - レート制限チェック
   - 入力検証（Zod）

3. Worker → キャッシュチェック
   - メッセージのハッシュ生成
   - KVストアで検索

4a. キャッシュヒット
   - キャッシュから結果を返す
   - レスポンス返却

4b. キャッシュミス
   - LangChainチェーン実行
   - OpenAI API呼び出し
   - 結果をキャッシュに保存
   - レスポンス返却

5. Worker → LangSmith
   - トレース情報送信
   - メトリクス記録
```

### LangGraphワークフローのフロー

```
1. クライアント → Worker
   POST /api/workflow
   {
     "message": "複雑なタスク",
     "workflowType": "multi-agent"
   }

2. Worker → グラフ実行
   ┌─────────────────────────────────┐
   │     Multi-Agent Workflow        │
   │                                 │
   │  START                          │
   │    │                            │
   │    ▼                            │
   │  Planner (計画立案)             │
   │    │                            │
   │    ▼                            │
   │  Researcher (情報収集)          │
   │    │                            │
   │    ▼                            │
   │  Writer (回答作成)              │
   │    │                            │
   │    ▼                            │
   │  Reviewer (品質チェック)        │
   │    │                            │
   │    ├─── 承認 ──▶ Finalize      │
   │    │                            │
   │    └─── 却下 ──▶ Writer (再試行)│
   │                                 │
   │  END                            │
   └─────────────────────────────────┘

3. 各ノード → OpenAI API
   - LLM呼び出し
   - 結果を状態に保存

4. 最終結果 → クライアント
   - 完成した回答を返却
```

## 主要な設計パターン

### 1. Chain of Responsibility

リクエスト処理のパイプライン:

```typescript
Request
  → CORSHandler
  → RateLimitHandler
  → ValidationHandler
  → BusinessLogicHandler
  → Response
```

### 2. Strategy Pattern

異なるワークフローの実装:

```typescript
interface WorkflowStrategy {
  execute(input: string): Promise<string>;
}

class SimpleWorkflow implements WorkflowStrategy {
  async execute(input: string) {
    return await runSimpleChat(env, input);
  }
}

class MultiAgentWorkflow implements WorkflowStrategy {
  async execute(input: string) {
    return await runMultiAgent(env, input);
  }
}
```

### 3. Decorator Pattern

キャッシングの追加:

```typescript
async function withCache<T>(
  cache: KVCache,
  key: string,
  fn: () => Promise<T>
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached) return cached;

  const result = await fn();
  await cache.set(key, result);
  return result;
}
```

### 4. State Machine Pattern

LangGraphのステートマシン:

```typescript
const workflow = new StateGraph<State>({
  channels: { /* ... */ }
});

workflow.addNode('nodeA', handlerA);
workflow.addNode('nodeB', handlerB);
workflow.addConditionalEdges('nodeA', router, ['nodeB', END]);
```

## パフォーマンス最適化

### 1. キャッシング戦略

```
┌──────────────────────────────────┐
│         Cache Layers             │
├──────────────────────────────────┤
│  1. Edge Cache (Cloudflare)      │
│     - 静的コンテンツ              │
│     - TTL: 24時間                │
├──────────────────────────────────┤
│  2. KV Storage (Application)     │
│     - LLMレスポンス               │
│     - TTL: 1-6時間                │
├──────────────────────────────────┤
│  3. Memory Cache (Runtime)       │
│     - プロンプトテンプレート      │
│     - 設定情報                    │
└──────────────────────────────────┘
```

### 2. ストリーミング

CPU時間制限対策:

```typescript
// 通常のレスポンス（CPU時間を消費）
const result = await generateLongResponse();
return new Response(result);

// ストリーミング（CPU時間を節約）
const stream = await generateStreamingResponse();
return new Response(stream, {
  headers: { 'Content-Type': 'text/event-stream' }
});
```

### 3. 並列処理

```typescript
// 逐次処理（遅い）
const result1 = await task1();
const result2 = await task2();
const result3 = await task3();

// 並列処理（速い）
const [result1, result2, result3] = await Promise.all([
  task1(),
  task2(),
  task3(),
]);
```

## セキュリティ

### 1. 多層防御

```
┌──────────────────────────────────┐
│      Security Layers             │
├──────────────────────────────────┤
│  1. Cloudflare WAF               │
│     - DDoS protection            │
│     - Bot mitigation             │
├──────────────────────────────────┤
│  2. Application Layer            │
│     - CORS設定                   │
│     - レート制限                  │
│     - 入力検証                    │
├──────────────────────────────────┤
│  3. API Key Protection           │
│     - Wrangler Secrets           │
│     - 環境変数管理                │
└──────────────────────────────────┘
```

### 2. 入力検証

```typescript
// Zodによる型安全な検証
const schema = z.object({
  message: z.string()
    .min(1)
    .max(10000)
    .refine(val => !/<script/i.test(val)), // XSS対策
});
```

## スケーラビリティ

### 水平スケーリング

Cloudflare Workersの自動スケーリング:

```
負荷に応じて自動的にインスタンスが増減

Low Traffic:  [Worker1]
              ↓
Medium Traffic: [Worker1] [Worker2] [Worker3]
              ↓
High Traffic: [Worker1] ... [Worker100]
```

### グローバル配置

```
ユーザーの最寄りのエッジで実行

[Tokyo User] → [Tokyo Edge Worker]
[NY User]    → [NY Edge Worker]
[London User]→ [London Edge Worker]
```

## モニタリングとオブザーバビリティ

### トレーシング

```
Request ID: abc-123
│
├─ CORS Check (0.1ms)
├─ Rate Limit (0.5ms)
├─ Validation (1ms)
├─ Cache Check (2ms)
└─ LLM Call (1500ms)
   ├─ Prompt Build (10ms)
   ├─ API Call (1400ms)
   │  └─ LangSmith Trace
   └─ Cache Write (90ms)
Total: 1503.6ms
```

### メトリクス

- リクエスト数
- レスポンスタイム（P50, P95, P99）
- エラー率
- キャッシュヒット率
- トークン使用量
- コスト

## まとめ

このアーキテクチャは以下の原則に基づいています:

1. **シンプルさ**: 理解しやすく、保守しやすい
2. **スケーラビリティ**: 負荷に応じて自動スケール
3. **レジリエンス**: エラーに強く、フォールバック機能
4. **パフォーマンス**: キャッシングとストリーミング
5. **セキュリティ**: 多層防御
6. **オブザーバビリティ**: 完全なトレーシングとモニタリング
