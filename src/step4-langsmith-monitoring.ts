/**
 * Step 4: LangSmithでのモニタリングとデバッグ
 *
 * このステップで学ぶこと:
 * - LangSmithの統合方法
 * - トレーシングの設定
 * - カスタムメトリクスの記録
 * - エラートラッキング
 * - フィードバックの収集
 * - パフォーマンスモニタリング
 */

import type { Env, ChatRequest, ChatResponse } from './types';
import { handleOptions, addCorsHeaders } from './lib/utils/cors';
import { createErrorResponse, APIError } from './lib/utils/error-handler';
import { validateEnv, validateRequestBody, chatRequestSchema } from './lib/utils/validation';
import { createSimpleChatChain } from './lib/chains/simple-chain';
import { runResearchAgent } from './lib/graphs/research-agent';
import { runMultiAgent } from './lib/graphs/multi-agent';
import {
  createLangSmithClient,
  configureLangSmith,
  logMetrics,
  logError,
  recordFeedback,
  type CustomMetrics,
} from './lib/monitoring/langsmith';
import { z } from 'zod';

/**
 * モニタリング付きチャットリクエストのスキーマ
 */
const monitoredChatRequestSchema = chatRequestSchema.extend({
  workflowType: z.enum(['simple', 'research', 'multi-agent']).default('simple'),
  includeMetrics: z.boolean().default(true),
});

/**
 * フィードバックリクエストのスキーマ
 */
const feedbackRequestSchema = z.object({
  runId: z.string().uuid(),
  score: z.number().min(0).max(1),
  comment: z.string().optional(),
});

/**
 * モニタリング付きチャットハンドラー
 */
async function handleMonitoredChat(request: Request, env: Env): Promise<Response> {
  const body = await validateRequestBody(request, monitoredChatRequestSchema);

  // LangSmithの設定
  configureLangSmith(env);
  const langsmithClient = createLangSmithClient(env);

  // 実行IDの生成
  const runId = crypto.randomUUID();
  const startTime = Date.now();

  let response: string;
  let success = false;
  let errorType: string | undefined;

  try {
    // ワークフロータイプに応じた処理
    switch (body.workflowType) {
      case 'simple': {
        const chain = createSimpleChatChain(env);
        response = await chain.invoke({ input: body.message });
        break;
      }
      case 'research':
        response = await runResearchAgent(env, body.message);
        break;
      case 'multi-agent':
        response = await runMultiAgent(env, body.message);
        break;
      default:
        throw new APIError('Invalid workflow type', 400);
    }

    success = true;
  } catch (error) {
    errorType = error instanceof Error ? error.name : 'UnknownError';

    // エラーのログ記録
    logError(
      runId,
      error as Error,
      {
        workflowType: body.workflowType,
        message: body.message,
      },
      langsmithClient
    );

    throw error;
  } finally {
    const endTime = Date.now();
    const executionTimeMs = endTime - startTime;

    // メトリクスの記録
    const metrics: CustomMetrics = {
      executionTimeMs,
      workflowType: body.workflowType,
      success,
      errorType,
    };

    logMetrics(runId, metrics, langsmithClient);
  }

  // レスポンスの作成
  const chatResponse: ChatResponse & { runId?: string; metrics?: CustomMetrics } = {
    response,
    conversationId: body.conversationId || crypto.randomUUID(),
    model: body.model || 'gpt-4o-mini',
  };

  // メトリクスを含める場合
  if (body.includeMetrics) {
    chatResponse.runId = runId;
    chatResponse.metrics = {
      executionTimeMs: Date.now() - startTime,
      workflowType: body.workflowType,
      success: true,
    };
  }

  return new Response(JSON.stringify(chatResponse, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'X-Run-ID': runId,
    },
  });
}

/**
 * フィードバックハンドラー
 */
async function handleFeedback(request: Request, env: Env): Promise<Response> {
  const body = await validateRequestBody(request, feedbackRequestSchema);

  const langsmithClient = createLangSmithClient(env);

  await recordFeedback(langsmithClient, body.runId, body.score, body.comment);

  return new Response(
    JSON.stringify({
      message: 'Feedback recorded successfully',
      runId: body.runId,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}

/**
 * メトリクスサマリーの取得
 */
async function handleMetricsSummary(env: Env): Promise<Response> {
  // 実際のアプリケーションでは、KVやDurable Objectsに保存したメトリクスを集計
  const summary = {
    message: 'Metrics summary is available in LangSmith dashboard',
    langsmithUrl: env.LANGSMITH_PROJECT
      ? `https://smith.langchain.com/projects/${env.LANGSMITH_PROJECT}`
      : 'https://smith.langchain.com/',
    features: [
      'リアルタイムトレーシング',
      'パフォーマンスメトリクス',
      'エラートラッキング',
      'コスト分析',
      'A/Bテスト',
    ],
  };

  return new Response(JSON.stringify(summary, null, 2), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * メインのfetch関数
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      validateEnv(env);

      const url = new URL(request.url);
      const { pathname } = url;

      if (request.method === 'OPTIONS') {
        return handleOptions();
      }

      let response: Response;

      if (pathname === '/api/chat' && request.method === 'POST') {
        response = await handleMonitoredChat(request, env);
      } else if (pathname === '/api/feedback' && request.method === 'POST') {
        response = await handleFeedback(request, env);
      } else if (pathname === '/api/metrics' && request.method === 'GET') {
        response = await handleMetricsSummary(env);
      } else if (pathname === '/health' && request.method === 'GET') {
        response = new Response(
          JSON.stringify({
            status: 'healthy',
            step: 4,
            features: [
              'langsmith',
              'tracing',
              'metrics',
              'feedback',
              'error-tracking',
            ],
            monitoring: {
              langsmithEnabled: !!env.LANGSMITH_API_KEY,
              project: env.LANGSMITH_PROJECT || 'default',
            },
          }),
          {
            headers: { 'Content-Type': 'application/json' },
          }
        );
      } else {
        throw new APIError('Endpoint not found', 404, 'NOT_FOUND');
      }

      return addCorsHeaders(response);
    } catch (error) {
      console.error('Error handling request:', error);
      const isDevelopment = env.ENVIRONMENT === 'development';
      const errorResponse = createErrorResponse(error as Error, isDevelopment);
      return addCorsHeaders(errorResponse);
    }
  },
};

/**
 * ベストプラクティスのポイント:
 *
 * 1. トレーシング
 *    - 環境変数での設定
 *    - 自動トレーシング機能の活用
 *    - カスタムタグとメタデータ
 *    - 実行IDの一貫した使用
 *
 * 2. メトリクス収集
 *    - 実行時間の計測
 *    - トークン使用量の追跡
 *    - キャッシュヒット率
 *    - 成功/失敗率
 *
 * 3. エラートラッキング
 *    - 詳細なエラーコンテキスト
 *    - スタックトレースの保存
 *    - エラー分類
 *    - アラート設定
 *
 * 4. フィードバックループ
 *    - ユーザーフィードバックの収集
 *    - スコアリングシステム
 *    - コメントの記録
 *    - 継続的な改善
 *
 * 5. パフォーマンスモニタリング
 *    - レイテンシ追跡
 *    - スループット測定
 *    - ボトルネックの特定
 *    - 最適化の検証
 *
 * 6. プライバシーとセキュリティ
 *    - 機密情報のフィルタリング
 *    - データ保持ポリシー
 *    - アクセス制御
 *
 * 使用例:
 *
 * // モニタリング付きチャット
 * curl -X POST https://your-worker.workers.dev/api/chat \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "message": "LangSmithの利点は？",
 *     "workflowType": "simple",
 *     "includeMetrics": true
 *   }'
 *
 * // フィードバックの送信
 * curl -X POST https://your-worker.workers.dev/api/feedback \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "runId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
 *     "score": 0.8,
 *     "comment": "とても役に立ちました"
 *   }'
 *
 * // メトリクスサマリーの取得
 * curl https://your-worker.workers.dev/api/metrics
 */
