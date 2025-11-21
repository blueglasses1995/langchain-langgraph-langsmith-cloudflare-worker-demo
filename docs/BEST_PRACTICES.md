# ベストプラクティスガイド

このドキュメントでは、LangChain、LangGraph、LangSmithをCloudflare Workers上で使用する際のベストプラクティスをまとめています。

## 目次

1. [パフォーマンス最適化](#パフォーマンス最適化)
2. [セキュリティ](#セキュリティ)
3. [エラーハンドリング](#エラーハンドリング)
4. [コスト最適化](#コスト最適化)
5. [モニタリングとデバッグ](#モニタリングとデバッグ)
6. [型安全性](#型安全性)
7. [テスト](#テスト)
8. [デプロイメント](#デプロイメント)

## パフォーマンス最適化

### 1. CPU時間制限の管理

Cloudflare Workersには厳しいCPU時間制限があります（無料プラン: 10ms、有料プラン: 50-100ms）。

**ベストプラクティス:**

```typescript
// ❌ 悪い例: 重い処理をブロッキングで実行
const result = await heavyComputation();
await anotherHeavyTask();

// ✅ 良い例: ストリーミングで分割して処理
const stream = await streamingComputation();
return new Response(stream);
```

**推奨事項:**
- ストリーミングレスポンスを使用
- 処理を分割して複数のリクエストに分散
- キャッシングを積極的に活用
- 不要な処理を削減

### 2. キャッシング戦略

```typescript
// KVストアを使用した効果的なキャッシング
const cacheKey = await hashString(userInput);
const cached = await cache.get<string>(cacheKey);

if (cached) {
  return cached; // キャッシュヒット
}

// キャッシュミスの場合のみLLMを呼び出し
const result = await llm.invoke(input);
await cache.set(cacheKey, result, { expirationTtl: 3600 });
```

**推奨TTL:**
- 静的コンテンツ: 24時間以上
- 動的だが頻繁に同じ結果: 1-6時間
- ユーザー固有だが再利用可能: 15-60分

### 3. バッチ処理

```typescript
// ✅ 良い例: 複数のリクエストをバッチ化
const results = await Promise.all([
  llm.invoke(prompt1),
  llm.invoke(prompt2),
  llm.invoke(prompt3),
]);
```

### 4. モデル選択

**推奨モデル:**
- シンプルなタスク: `gpt-4o-mini` (高速、低コスト)
- 複雑なタスク: `gpt-4o` (高品質)
- 分類/抽出: `gpt-4o-mini` で十分

## セキュリティ

### 1. APIキーの管理

```typescript
// ❌ 絶対にしてはいけない
const OPENAI_API_KEY = 'sk-...'; // ハードコード

// ✅ 正しい方法
const apiKey = env.OPENAI_API_KEY; // 環境変数から取得
```

**推奨事項:**
- すべてのAPIキーは環境変数で管理
- Wrangler Secretsを使用
- `.env`ファイルを`.gitignore`に追加
- 定期的にキーをローテーション

### 2. 入力検証

```typescript
// Zodを使用した厳格な検証
const requestSchema = z.object({
  message: z.string()
    .min(1, 'メッセージは必須です')
    .max(10000, 'メッセージが長すぎます'),
  // XSS対策: HTMLタグを拒否
  .refine(val => !/<[^>]*>/.test(val), 'HTMLタグは使用できません'),
});

const validated = requestSchema.parse(userInput);
```

### 3. レート制限

```typescript
// IPベースのレート制限
const rateLimiter = new RateLimiter({
  maxRequests: 10,
  windowMs: 60000, // 1分
});

if (!await rateLimiter.check(clientIP)) {
  throw new RateLimitError();
}
```

### 4. CORS設定

```typescript
// 本番環境では特定のオリジンのみ許可
const corsOptions = {
  allowedOrigins: env.ENVIRONMENT === 'production'
    ? ['https://yourdomain.com']
    : ['*'],
  allowedMethods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
```

## エラーハンドリング

### 1. グレースフルデグラデーション

```typescript
try {
  return await primaryService();
} catch (error) {
  console.error('Primary service failed:', error);
  // フォールバックサービスを使用
  return await fallbackService();
}
```

### 2. カスタムエラークラス

```typescript
class AIServiceError extends APIError {
  constructor(message: string, cause?: Error) {
    super(message, 503, 'AI_SERVICE_ERROR');
    this.cause = cause;
  }
}

// 使用例
throw new AIServiceError(
  'OpenAI APIが利用できません',
  originalError
);
```

### 3. リトライロジック

```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
  throw new Error('Max retries exceeded');
}
```

## コスト最適化

### 1. プロンプト最適化

```typescript
// ❌ 冗長なプロンプト
const prompt = `
以下の質問に対して、可能な限り詳細に、そして丁寧に回答してください。
回答は日本語で行い、専門用語がある場合は説明を加えてください。
また、例を複数提供し、参考となる情報源があれば記載してください。
質問: ${question}
`;

// ✅ 最適化されたプロンプト
const prompt = `簡潔に回答してください:\n${question}`;
```

### 2. トークン制限

```typescript
const model = new ChatOpenAI({
  modelName: 'gpt-4o-mini',
  maxTokens: 500, // 最大トークン数を制限
  temperature: 0.7,
});
```

### 3. キャッシングによるAPI呼び出し削減

```typescript
// 同じ入力に対する重複呼び出しを防ぐ
const result = await withCache(
  cache,
  cacheKey,
  () => llm.invoke(prompt),
  3600 // 1時間キャッシュ
);
```

## モニタリングとデバッグ

### 1. LangSmithの活用

```typescript
// トレーシングの有効化
configureLangSmith(env);

// カスタムメトリクスの記録
logMetrics(runId, {
  executionTimeMs: Date.now() - startTime,
  tokenUsage: { prompt: 100, completion: 50, total: 150 },
  success: true,
});
```

### 2. 構造化ログ

```typescript
// ✅ 構造化されたログ
console.log(JSON.stringify({
  level: 'info',
  message: 'Request processed',
  runId,
  executionTimeMs,
  userId,
  timestamp: new Date().toISOString(),
}));

// ❌ 非構造化ログ
console.log('Request processed in ' + executionTimeMs + 'ms');
```

### 3. エラートラッキング

```typescript
try {
  await processRequest();
} catch (error) {
  logError(runId, error, {
    userId,
    requestPath,
    userAgent: request.headers.get('user-agent'),
  }, langsmithClient);
  throw error;
}
```

## 型安全性

### 1. 厳格なTypeScript設定

```json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

### 2. Zodによるランタイム検証

```typescript
// 型定義とランタイム検証を組み合わせる
const schema = z.object({
  message: z.string(),
  model: z.string().optional(),
});

type ChatRequest = z.infer<typeof schema>;

// 使用時
const request: ChatRequest = schema.parse(userInput);
```

### 3. 環境変数の型定義

```typescript
export interface Env {
  OPENAI_API_KEY: string;
  LANGSMITH_API_KEY?: string;
  CACHE?: KVNamespace;
}
```

## テスト

### 1. ユニットテスト

```typescript
import { describe, it, expect } from 'vitest';

describe('Chat Chain', () => {
  it('should process simple messages', async () => {
    const result = await runSimpleChat(mockEnv, 'Hello');
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
  });
});
```

### 2. モックの使用

```typescript
const mockEnv: Env = {
  OPENAI_API_KEY: 'test-key',
  ENVIRONMENT: 'development',
};

// OpenAI APIのモック
vi.mock('@langchain/openai', () => ({
  ChatOpenAI: vi.fn().mockImplementation(() => ({
    invoke: vi.fn().mockResolvedValue('Mock response'),
  })),
}));
```

### 3. 統合テスト

```typescript
describe('End-to-End Workflow', () => {
  it('should handle complete chat flow', async () => {
    const request = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message: 'Test' }),
    });

    const response = await worker.fetch(request, mockEnv, mockCtx);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toHaveProperty('response');
  });
});
```

## デプロイメント

### 1. 段階的ロールアウト

```bash
# ステージング環境にデプロイ
wrangler deploy --env staging

# テスト後、本番環境にデプロイ
wrangler deploy --env production
```

### 2. 環境別設定

```toml
# wrangler.toml
[env.staging]
name = "my-worker-staging"
vars = { ENVIRONMENT = "staging" }

[env.production]
name = "my-worker-production"
vars = { ENVIRONMENT = "production" }
```

### 3. デプロイ前チェックリスト

- [ ] すべてのテストがパス
- [ ] 型チェックがエラーなし
- [ ] 環境変数が正しく設定されている
- [ ] LangSmithのトレーシングが有効
- [ ] レート制限が設定されている
- [ ] エラーハンドリングが適切
- [ ] ログが構造化されている
- [ ] セキュリティレビュー完了

### 4. モニタリング設定

デプロイ後:
- LangSmithダッシュボードで初回リクエストを確認
- エラー率をモニター
- レスポンスタイムをチェック
- コストを追跡

## まとめ

これらのベストプラクティスに従うことで:

- **パフォーマンス**: CPU時間制限内で効率的に動作
- **セキュリティ**: APIキーと入力データを適切に保護
- **信頼性**: エラーに強く、グレースフルに動作
- **コスト効率**: 無駄なAPI呼び出しを削減
- **保守性**: 型安全で、テストしやすいコード
- **可観測性**: 問題を素早く特定し、解決

継続的に改善し、新しいベストプラクティスを取り入れることが重要です。
